package query

import (
	"context"
	"errors"
	"io"
	"strings"
	"testing"
	"time"

	"github.com/tokushun109/tocoriri/backend/internal/shared/id"
	"github.com/tokushun109/tocoriri/backend/internal/usecase"
)

type stubQueryReader struct {
	listRes            *ProductPage
	listErr            error
	listQuery          ListProductsQuery
	listByCatRes       []*CategoryProducts
	listByCatErr       error
	listByCatQuery     ListCategoryProductsQuery
	listCarouselRes    []*CarouselItem
	listCarouselErr    error
	listCarouselCalled bool
	listCarouselQuery  ListCarouselQuery
	getRes             *Product
	getErr             error
	exportCSVRes       []*ProductCSVRow
	exportCSVErr       error
}

func (s *stubQueryReader) ListProducts(ctx context.Context, q ListProductsQuery) (*ProductPage, error) {
	s.listQuery = q
	if s.listErr != nil {
		return nil, s.listErr
	}
	return s.listRes, nil
}

func (s *stubQueryReader) ListCategoryProducts(ctx context.Context, q ListCategoryProductsQuery) ([]*CategoryProducts, error) {
	s.listByCatQuery = q
	if s.listByCatErr != nil {
		return nil, s.listByCatErr
	}
	return s.listByCatRes, nil
}

func (s *stubQueryReader) ListCarouselItems(ctx context.Context, q ListCarouselQuery) ([]*CarouselItem, error) {
	s.listCarouselCalled = true
	s.listCarouselQuery = q
	if s.listCarouselErr != nil {
		return nil, s.listCarouselErr
	}
	return s.listCarouselRes, nil
}

func (s *stubQueryReader) GetProductByUUID(ctx context.Context, productUUID string) (*Product, error) {
	if s.getErr != nil {
		return nil, s.getErr
	}
	return s.getRes, nil
}

func (s *stubQueryReader) ExportProductsCSV(ctx context.Context, q ExportProductsCSVQuery) ([]*ProductCSVRow, error) {
	if s.exportCSVErr != nil {
		return nil, s.exportCSVErr
	}
	return s.exportCSVRes, nil
}

type stubStorage struct {
	presignURL string
	presignErr error
}

func (s *stubStorage) Put(ctx context.Context, key string, contentType string, data []byte) error {
	return nil
}

func (s *stubStorage) Get(ctx context.Context, key string) (io.ReadCloser, error) {
	return nil, nil
}

func (s *stubStorage) Delete(ctx context.Context, key string) error {
	return nil
}

func (s *stubStorage) PresignGet(ctx context.Context, key string, expires time.Duration) (string, error) {
	if s.presignErr != nil {
		return "", s.presignErr
	}
	return s.presignURL, nil
}

func TestListProducts(t *testing.T) {
	t.Run("modeが不正なときバリデーションエラーで失敗する", func(t *testing.T) {
		s := &Service{}

		_, err := s.List(context.Background(), ListProductsQuery{Mode: "invalid", Category: "all", Limit: 20, Page: 1, Target: "all"})
		if err == nil || !errors.Is(err, usecase.ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})

	t.Run("pageまたはlimitが不正なときバリデーションエラーで失敗する", func(t *testing.T) {
		s := &Service{}

		_, err := s.List(context.Background(), ListProductsQuery{Mode: "all", Category: "all", Limit: 0, Page: 1, Target: "all"})
		if err == nil || !errors.Is(err, usecase.ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}

		_, err = s.List(context.Background(), ListProductsQuery{Mode: "all", Category: "all", Limit: 20, Page: 0, Target: "all"})
		if err == nil || !errors.Is(err, usecase.ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})

	t.Run("keywordが長すぎるときバリデーションエラーで失敗する", func(t *testing.T) {
		s := &Service{}

		_, err := s.List(context.Background(), ListProductsQuery{
			Mode:     "all",
			Category: "all",
			Keyword:  strings.Repeat("あ", 101),
			Limit:    20,
			Page:     1,
			Target:   "all",
		})
		if err == nil || !errors.Is(err, usecase.ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})

	t.Run("statusが不正なときバリデーションエラーで失敗する", func(t *testing.T) {
		s := &Service{}

		_, err := s.List(context.Background(), ListProductsQuery{Mode: "all", ActiveStatus: "invalid", Category: "all", Limit: 20, Page: 1, Target: "all"})
		if err == nil || !errors.Is(err, usecase.ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}

		_, err = s.List(context.Background(), ListProductsQuery{Mode: "all", Category: "all", RecommendStatus: "invalid", Limit: 20, Page: 1, Target: "all"})
		if err == nil || !errors.Is(err, usecase.ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})

	t.Run("価格範囲が不正なときバリデーションエラーで失敗する", func(t *testing.T) {
		s := &Service{}
		minPrice := 3000
		maxPrice := 1000

		_, err := s.List(context.Background(), ListProductsQuery{
			Mode:     "all",
			Category: "all",
			Limit:    20,
			MaxPrice: &maxPrice,
			MinPrice: &minPrice,
			Page:     1,
			Target:   "all",
		})
		if err == nil || !errors.Is(err, usecase.ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})

	t.Run("query readerがエラーを返したとき内部エラーを返す", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				listErr: errors.New("db error"),
			},
		}

		_, err := s.List(context.Background(), ListProductsQuery{Mode: "all", Category: "all", Limit: 20, Page: 1, Target: "all"})
		if err == nil || !errors.Is(err, usecase.ErrInternal) {
			t.Fatalf("expected ErrInternal, got %v", err)
		}
	})

	t.Run("presignに失敗したとき内部エラーを返す", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				listRes: &ProductPage{
					Products: []*Product{
						{
							UUID: "product-uuid",
							ProductImages: []ProductImage{
								{Path: "img/product/path.png"},
							},
						},
					},
				},
			},
			storage: &stubStorage{presignErr: errors.New("s3 error")},
		}

		_, err := s.List(context.Background(), ListProductsQuery{Mode: "all", Category: "all", Limit: 20, Page: 1, Target: "all"})
		if err == nil || !errors.Is(err, usecase.ErrInternal) {
			t.Fatalf("expected ErrInternal, got %v", err)
		}
	})

	t.Run("有効な入力を渡したとき一覧取得に成功しapiPathが設定される", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				listRes: &ProductPage{
					PageInfo: OffsetPageInfo{
						Page:       2,
						Limit:      20,
						Total:      21,
						TotalPages: 2,
					},
					Products: []*Product{
						{
							UUID: "product-uuid",
							ProductImages: []ProductImage{
								{Path: "img/product/path.png"},
							},
						},
					},
				},
			},
			storage: &stubStorage{presignURL: "https://signed.example.com/path"},
		}
		minPrice := 1000
		maxPrice := 3000

		productPage, err := s.List(context.Background(), ListProductsQuery{
			Mode:            "all",
			ActiveStatus:    "active",
			Category:        "all",
			Keyword:         "  ピアス  ",
			Limit:           20,
			MaxPrice:        &maxPrice,
			MinPrice:        &minPrice,
			Page:            2,
			RecommendStatus: "recommended",
			TagUUIDs:        []string{" tag-1 ", "", "tag-2"},
			Target:          "all",
		})
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if productPage.PageInfo.TotalPages != 2 {
			t.Fatalf("unexpected page info: %+v", productPage.PageInfo)
		}
		if len(productPage.Products) != 1 || len(productPage.Products[0].ProductImages) != 1 {
			t.Fatalf("unexpected products: %+v", productPage.Products)
		}
		if productPage.Products[0].ProductImages[0].APIPath != "https://signed.example.com/path" {
			t.Fatalf("unexpected api path: %s", productPage.Products[0].ProductImages[0].APIPath)
		}
		reader := s.queryReader.(*stubQueryReader)
		if reader.listQuery.Page != 2 || reader.listQuery.Limit != 20 || reader.listQuery.Keyword != "ピアス" {
			t.Fatalf("unexpected query: %+v", reader.listQuery)
		}
		if reader.listQuery.ActiveStatus != "active" || reader.listQuery.RecommendStatus != "recommended" {
			t.Fatalf("unexpected status query: %+v", reader.listQuery)
		}
		if reader.listQuery.MinPrice == nil || *reader.listQuery.MinPrice != 1000 || reader.listQuery.MaxPrice == nil || *reader.listQuery.MaxPrice != 3000 {
			t.Fatalf("unexpected price query: %+v", reader.listQuery)
		}
		if len(reader.listQuery.TagUUIDs) != 2 || reader.listQuery.TagUUIDs[0] != "tag-1" || reader.listQuery.TagUUIDs[1] != "tag-2" {
			t.Fatalf("unexpected tag query: %+v", reader.listQuery)
		}
	})
}

func TestListCarousel(t *testing.T) {
	t.Run("query readerがエラーを返したとき内部エラーを返す", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				listCarouselErr: errors.New("db error"),
			},
		}

		_, err := s.ListCarousel(context.Background())
		if err == nil || !errors.Is(err, usecase.ErrInternal) {
			t.Fatalf("expected ErrInternal, got %v", err)
		}
	})

	t.Run("presignに失敗したとき内部エラーを返す", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				listCarouselRes: []*CarouselItem{
					{
						Product: &Product{
							UUID: "product-uuid",
							ProductImages: []ProductImage{
								{Path: "img/product/path.png"},
							},
						},
					},
				},
			},
			storage: &stubStorage{presignErr: errors.New("s3 error")},
		}

		_, err := s.ListCarousel(context.Background())
		if err == nil || !errors.Is(err, usecase.ErrInternal) {
			t.Fatalf("expected ErrInternal, got %v", err)
		}
	})

	t.Run("有効な入力を渡したときカルーセル一覧取得に成功しapiPathが設定される", func(t *testing.T) {
		reader := &stubQueryReader{
			listCarouselRes: []*CarouselItem{
				{
					Product: &Product{
						UUID: "product-1",
						ProductImages: []ProductImage{
							{Path: "img/product/first.png"},
						},
					},
				},
				{
					Product: &Product{
						UUID:          "product-2",
						ProductImages: []ProductImage{},
					},
				},
			},
		}
		s := &Service{
			queryReader: reader,
			storage:     &stubStorage{presignURL: "https://signed.example.com/path"},
		}

		items, err := s.ListCarousel(context.Background())
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if !reader.listCarouselCalled {
			t.Fatalf("expected ListCarouselItems called")
		}
		if reader.listCarouselQuery.Limit != defaultCarouselLimit {
			t.Fatalf("unexpected carousel limit: %d", reader.listCarouselQuery.Limit)
		}
		if len(items) != 1 {
			t.Fatalf("expected 1 item, got %d", len(items))
		}
		if items[0].APIPath != "https://signed.example.com/path" {
			t.Fatalf("unexpected api path: %s", items[0].APIPath)
		}
		if len(items[0].Product.ProductImages) != 1 || items[0].Product.ProductImages[0].APIPath != "https://signed.example.com/path" {
			t.Fatalf("unexpected product image api path: %+v", items[0].Product.ProductImages)
		}
	})
}

func TestListProductsByCategory(t *testing.T) {
	t.Run("categoryまたはtargetが不正なときバリデーションエラーで失敗する", func(t *testing.T) {
		s := &Service{}

		_, err := s.ListByCategory(context.Background(), ListCategoryProductsQuery{Category: "", Limit: 4, Target: "all"})
		if err == nil || !errors.Is(err, usecase.ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})

	t.Run("categoryが存在しないときNotFoundエラーを返す", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				listByCatErr: ErrCategoryNotFound,
			},
		}

		_, err := s.ListByCategory(context.Background(), ListCategoryProductsQuery{
			Category: id.GenerateUUID(),
			Limit:    4,
			Target:   "all",
		})
		if err == nil || !errors.Is(err, usecase.ErrNotFound) {
			t.Fatalf("expected ErrNotFound, got %v", err)
		}
	})

	t.Run("category=allでcursorを渡したときバリデーションエラーで失敗する", func(t *testing.T) {
		s := &Service{}

		_, err := s.ListByCategory(context.Background(), ListCategoryProductsQuery{
			Category: "all",
			Cursor:   "next-cursor",
			Limit:    4,
			Target:   "all",
		})
		if err == nil || !errors.Is(err, usecase.ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})

	t.Run("query readerがエラーを返したとき内部エラーを返す", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				listByCatErr: errors.New("db error"),
			},
		}

		_, err := s.ListByCategory(context.Background(), ListCategoryProductsQuery{Category: "all", Limit: 4, Target: "all"})
		if err == nil || !errors.Is(err, usecase.ErrInternal) {
			t.Fatalf("expected ErrInternal, got %v", err)
		}
	})

	t.Run("cursorが不正なときバリデーションエラーを返す", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				listByCatErr: ErrInvalidCursor,
			},
		}

		_, err := s.ListByCategory(context.Background(), ListCategoryProductsQuery{
			Category: id.GenerateUUID(),
			Cursor:   "invalid-cursor",
			Limit:    8,
			Target:   "all",
		})
		if err == nil || !errors.Is(err, usecase.ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})

	t.Run("presignに失敗したとき内部エラーを返す", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				listByCatRes: []*CategoryProducts{
					{
						Category: Classification{UUID: "category-uuid", Name: "category"},
						Products: []*Product{
							{
								UUID: "product-uuid",
								ProductImages: []ProductImage{
									{Path: "img/product/path.png"},
								},
							},
						},
					},
				},
			},
			storage: &stubStorage{presignErr: errors.New("s3 error")},
		}

		_, err := s.ListByCategory(context.Background(), ListCategoryProductsQuery{Category: "all", Limit: 4, Target: "all"})
		if err == nil || !errors.Is(err, usecase.ErrInternal) {
			t.Fatalf("expected ErrInternal, got %v", err)
		}
	})

	t.Run("有効な入力を渡したときカテゴリ別一覧取得に成功し空カテゴリも維持される", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				listByCatRes: []*CategoryProducts{
					{
						Category: Classification{UUID: "category-1", Name: "Category 1"},
						PageInfo: PageInfo{HasMore: true, NextCursor: "next-cursor"},
						Products: []*Product{
							{
								UUID: "product-1",
								ProductImages: []ProductImage{
									{Path: "img/product/path.png"},
								},
							},
						},
					},
					{
						Category: Classification{UUID: "category-2", Name: "Category 2"},
						Products: []*Product{},
					},
				},
			},
			storage: &stubStorage{presignURL: "https://signed.example.com/path"},
		}

		categoryProducts, err := s.ListByCategory(context.Background(), ListCategoryProductsQuery{
			Category: "all",
			Limit:    4,
			Target:   "all",
		})
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if len(categoryProducts) != 2 {
			t.Fatalf("expected 2 categories, got %d", len(categoryProducts))
		}
		if len(categoryProducts[0].Products) != 1 {
			t.Fatalf("expected first category products length 1, got %d", len(categoryProducts[0].Products))
		}
		if len(categoryProducts[1].Products) != 0 {
			t.Fatalf("expected second category products length 0, got %d", len(categoryProducts[1].Products))
		}
		if categoryProducts[0].Products[0].ProductImages[0].APIPath != "https://signed.example.com/path" {
			t.Fatalf("unexpected api path: %s", categoryProducts[0].Products[0].ProductImages[0].APIPath)
		}
		if !categoryProducts[0].PageInfo.HasMore || categoryProducts[0].PageInfo.NextCursor != "next-cursor" {
			t.Fatalf("unexpected page info: %+v", categoryProducts[0].PageInfo)
		}
	})
}

func TestGetProduct(t *testing.T) {
	t.Run("productUUIDが不正なときバリデーションエラーで失敗する", func(t *testing.T) {
		s := &Service{}

		_, err := s.Get(context.Background(), "invalid-uuid")
		if err == nil || !errors.Is(err, usecase.ErrInvalidInput) {
			t.Fatalf("expected ErrInvalidInput, got %v", err)
		}
	})

	t.Run("対象が見つからないときNotFoundエラーを返す", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{getRes: nil},
		}

		_, err := s.Get(context.Background(), id.GenerateUUID())
		if err == nil || !errors.Is(err, usecase.ErrNotFound) {
			t.Fatalf("expected ErrNotFound, got %v", err)
		}
	})

	t.Run("有効な入力を渡したとき詳細取得に成功しapiPathが設定される", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				getRes: &Product{
					UUID: "product-uuid",
					ProductImages: []ProductImage{
						{Path: "img/product/detail.png"},
					},
				},
			},
			storage: &stubStorage{presignURL: "https://signed.example.com/detail"},
		}

		product, err := s.Get(context.Background(), id.GenerateUUID())
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if product == nil || len(product.ProductImages) != 1 {
			t.Fatalf("unexpected product: %+v", product)
		}
		if product.ProductImages[0].APIPath != "https://signed.example.com/detail" {
			t.Fatalf("unexpected api path: %s", product.ProductImages[0].APIPath)
		}
	})
}

func TestExportCSV(t *testing.T) {
	t.Run("query readerがエラーを返したとき内部エラーを返す", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{exportCSVErr: errors.New("db error")},
		}

		_, err := s.ExportCSV(context.Background())
		if err == nil || !errors.Is(err, usecase.ErrInternal) {
			t.Fatalf("expected ErrInternal, got %v", err)
		}
	})

	t.Run("有効な入力を渡したときCSV出力データを返す", func(t *testing.T) {
		s := &Service{
			queryReader: &stubQueryReader{
				exportCSVRes: []*ProductCSVRow{
					{
						UUID:         "11111111-1111-4111-8111-111111111111",
						Name:         "product",
						Price:        intPtr(1000),
						CategoryName: "cat",
						TargetName:   "target",
					},
				},
			},
		}

		rows, err := s.ExportCSV(context.Background())
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if len(rows) != 1 {
			t.Fatalf("expected 1 row, got %d", len(rows))
		}
		if rows[0].Name != "product" {
			t.Fatalf("unexpected name: %s", rows[0].Name)
		}
	})
}

func intPtr(v int) *int {
	return &v
}
