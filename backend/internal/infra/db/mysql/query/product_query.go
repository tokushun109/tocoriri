package query

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

	"github.com/jmoiron/sqlx"

	dbcursor "github.com/tokushun109/tocoriri/backend/internal/infra/db/cursor"
	"github.com/tokushun109/tocoriri/backend/internal/infra/db/mysql/mysqlutil"
	usecaseProductQuery "github.com/tokushun109/tocoriri/backend/internal/usecase/product/query"
)

type ProductQueryReader struct {
	db *sqlx.DB
}

type productBaseRow struct {
	ID           uint           `db:"id"`
	UUID         string         `db:"uuid"`
	Name         string         `db:"name"`
	Description  sql.NullString `db:"description"`
	CreatedAt    time.Time      `db:"created_at"`
	Price        sql.NullInt64  `db:"price"`
	IsActive     bool           `db:"is_active"`
	IsRecommend  bool           `db:"is_recommend"`
	CategoryUUID sql.NullString `db:"category_uuid"`
	CategoryName sql.NullString `db:"category_name"`
	TargetUUID   sql.NullString `db:"target_uuid"`
	TargetName   sql.NullString `db:"target_name"`
}

type productTagRow struct {
	ProductUUID string `db:"product_uuid"`
	TagUUID     string `db:"tag_uuid"`
	TagName     string `db:"tag_name"`
}

type productImageRow struct {
	ProductUUID  string `db:"product_uuid"`
	UUID         string `db:"uuid"`
	Name         string `db:"name"`
	MimeType     string `db:"mime_type"`
	Path         string `db:"path"`
	DisplayOrder int    `db:"display_order"`
}

type productSiteDetailRow struct {
	ProductUUID   string `db:"product_uuid"`
	UUID          string `db:"uuid"`
	DetailURL     string `db:"detail_url"`
	SalesSiteUUID string `db:"sales_site_uuid"`
	SalesSiteName string `db:"sales_site_name"`
}

type categoryRow struct {
	UUID string `db:"uuid"`
	Name string `db:"name"`
}

type productCSVRow struct {
	UUID         string         `db:"uuid"`
	Name         string         `db:"name"`
	Price        sql.NullInt64  `db:"price"`
	CategoryName sql.NullString `db:"category_name"`
	TargetName   sql.NullString `db:"target_name"`
}

func NewProductQueryReader(db *sqlx.DB) *ProductQueryReader {
	return &ProductQueryReader{db: db}
}

// keywordLikeReplacer は LIKE のワイルドカード（%, _）とエスケープ文字（\）を無効化する。
// strings.NewReplacer はスレッドセーフで使い回せるため、パッケージ変数として再利用する。
var keywordLikeReplacer = strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`)

func escapeLikeKeyword(keyword string) string {
	return keywordLikeReplacer.Replace(keyword)
}

func placeholders(count int) string {
	if count <= 0 {
		return ""
	}

	values := make([]string, count)
	for i := range values {
		values[i] = "?"
	}
	return strings.Join(values, ",")
}

func (r *ProductQueryReader) ListProducts(ctx context.Context, q usecaseProductQuery.ListProductsQuery) (*usecaseProductQuery.ProductPage, error) {
	if q.Page <= 0 || q.Limit <= 0 {
		return &usecaseProductQuery.ProductPage{
			PageInfo: usecaseProductQuery.OffsetPageInfo{
				Page:  q.Page,
				Limit: q.Limit,
			},
			Products: []*usecaseProductQuery.Product{},
		}, nil
	}

	fromWhereQuery := `
		FROM product p
		LEFT JOIN category c ON c.uuid = p.category_uuid AND c.deleted_at IS NULL
		LEFT JOIN target t ON t.uuid = p.target_uuid AND t.deleted_at IS NULL
		WHERE p.deleted_at IS NULL
	`
	args := make([]any, 0, 2)
	if q.Mode == "active" {
		fromWhereQuery += ` AND p.is_active = 1`
	}
	switch q.ActiveStatus {
	case "active":
		fromWhereQuery += ` AND p.is_active = 1`
	case "inactive":
		fromWhereQuery += ` AND p.is_active = 0`
	}
	switch q.RecommendStatus {
	case "recommended":
		fromWhereQuery += ` AND p.is_recommend = 1`
	case "not_recommended":
		fromWhereQuery += ` AND p.is_recommend = 0`
	}
	if q.Category != "all" {
		fromWhereQuery += ` AND c.uuid = ?`
		args = append(args, q.Category)
	}
	if q.Target != "all" {
		fromWhereQuery += ` AND t.uuid = ?`
		args = append(args, q.Target)
	}
	if q.Keyword != "" {
		fromWhereQuery += ` AND p.name LIKE ? ESCAPE '\\'`
		args = append(args, "%"+escapeLikeKeyword(q.Keyword)+"%")
	}
	if q.MinPrice != nil {
		fromWhereQuery += ` AND p.price >= ?`
		args = append(args, *q.MinPrice)
	}
	if q.MaxPrice != nil {
		fromWhereQuery += ` AND p.price <= ?`
		args = append(args, *q.MaxPrice)
	}
	if len(q.TagUUIDs) > 0 {
		fromWhereQuery += ` AND EXISTS (
			SELECT 1
			FROM product_to_tag ptt
			INNER JOIN tag tg ON tg.uuid = ptt.tag_uuid AND tg.deleted_at IS NULL
			WHERE ptt.product_uuid = p.uuid
			  AND tg.uuid IN (` + placeholders(len(q.TagUUIDs)) + `)
		)`
		for _, tagUUID := range q.TagUUIDs {
			args = append(args, tagUUID)
		}
	}

	var total int
	if err := r.db.GetContext(ctx, &total, `SELECT COUNT(*) `+fromWhereQuery, args...); err != nil {
		return nil, err
	}

	totalPages := 0
	if total > 0 {
		totalPages = (total + q.Limit - 1) / q.Limit
	}
	if total == 0 || q.Page > totalPages {
		return &usecaseProductQuery.ProductPage{
			PageInfo: usecaseProductQuery.OffsetPageInfo{
				Page:       q.Page,
				Limit:      q.Limit,
				Total:      total,
				TotalPages: totalPages,
			},
			Products: []*usecaseProductQuery.Product{},
		}, nil
	}

	offset := (q.Page - 1) * q.Limit
	query := `
		SELECT
			p.id,
			p.uuid,
			p.name,
			p.description,
			p.price,
			p.is_active,
			p.is_recommend,
			c.uuid AS category_uuid,
			c.name AS category_name,
			t.uuid AS target_uuid,
			t.name AS target_name
	` + fromWhereQuery + ` ORDER BY p.created_at DESC, p.id DESC LIMIT ? OFFSET ?`
	listArgs := append(append([]any{}, args...), q.Limit, offset)

	rows := []productBaseRow{}
	if err := r.db.SelectContext(ctx, &rows, query, listArgs...); err != nil {
		return nil, err
	}

	products := buildProductsFromRows(rows)
	if len(products) > 0 {
		if err := r.fillChildren(ctx, products); err != nil {
			return nil, err
		}
	}

	return &usecaseProductQuery.ProductPage{
		PageInfo: usecaseProductQuery.OffsetPageInfo{
			Page:       q.Page,
			Limit:      q.Limit,
			Total:      total,
			TotalPages: totalPages,
		},
		Products: products,
	}, nil
}

func (r *ProductQueryReader) ListCategoryProducts(ctx context.Context, q usecaseProductQuery.ListCategoryProductsQuery) ([]*usecaseProductQuery.CategoryProducts, error) {
	if q.Category != "all" {
		foundCategory, found, err := r.findCategoryByUUID(ctx, q.Category)
		if err != nil {
			return nil, err
		}
		if !found {
			return nil, usecaseProductQuery.ErrCategoryNotFound
		}

		products, pageInfo, err := r.listCategoryProductPage(ctx, q.Category, q.Target, q.Limit, q.Cursor)
		if err != nil {
			return nil, err
		}

		return []*usecaseProductQuery.CategoryProducts{
			{
				Category: foundCategory,
				PageInfo: pageInfo,
				Products: products,
			},
		}, nil
	}

	categories, err := r.listUsedCategories(ctx)
	if err != nil {
		return nil, err
	}
	if len(categories) == 0 {
		return []*usecaseProductQuery.CategoryProducts{}, nil
	}

	result := make([]*usecaseProductQuery.CategoryProducts, 0, len(categories))
	for _, category := range categories {
		products, pageInfo, err := r.listCategoryProductPage(ctx, category.UUID, q.Target, q.Limit, "")
		if err != nil {
			return nil, err
		}

		result = append(result, &usecaseProductQuery.CategoryProducts{
			Category: category,
			PageInfo: pageInfo,
			Products: products,
		})
	}

	return result, nil
}

func (r *ProductQueryReader) listCategoryProductPage(
	ctx context.Context,
	categoryUUID string,
	target string,
	limit int,
	cursor string,
) ([]*usecaseProductQuery.Product, usecaseProductQuery.PageInfo, error) {
	if limit <= 0 {
		return []*usecaseProductQuery.Product{}, usecaseProductQuery.PageInfo{}, nil
	}

	query := `
		SELECT
			p.id,
			p.uuid,
			p.name,
			p.description,
			p.created_at,
			p.price,
			p.is_active,
			p.is_recommend,
			c.uuid AS category_uuid,
			c.name AS category_name,
			t.uuid AS target_uuid,
			t.name AS target_name
		FROM product p
		LEFT JOIN category c ON c.uuid = p.category_uuid AND c.deleted_at IS NULL
		LEFT JOIN target t ON t.uuid = p.target_uuid AND t.deleted_at IS NULL
		WHERE p.deleted_at IS NULL
		  AND p.is_active = 1
		  AND c.uuid = ?
	`

	args := make([]any, 0, 5)
	args = append(args, categoryUUID)
	if target != "all" {
		query += ` AND t.uuid = ?`
		args = append(args, target)
	}

	if cursor != "" {
		cursorValue, err := dbcursor.Decode(cursor)
		if err != nil {
			if errors.Is(err, dbcursor.ErrInvalid) {
				return nil, usecaseProductQuery.PageInfo{}, usecaseProductQuery.ErrInvalidCursor
			}
			return nil, usecaseProductQuery.PageInfo{}, err
		}

		query += ` AND (p.created_at < ? OR (p.created_at = ? AND p.id < ?))`
		args = append(args, cursorValue.CreatedAt, cursorValue.CreatedAt, cursorValue.ID)
	}

	query += ` ORDER BY p.created_at DESC, p.id DESC LIMIT ?`
	args = append(args, limit+1)

	rows := []productBaseRow{}
	if err := r.db.SelectContext(ctx, &rows, query, args...); err != nil {
		return nil, usecaseProductQuery.PageInfo{}, err
	}

	hasMore := len(rows) > limit
	if hasMore {
		rows = rows[:limit]
	}

	products := buildProductsFromRows(rows)
	if len(products) == 0 {
		return products, usecaseProductQuery.PageInfo{}, nil
	}

	if err := r.fillChildren(ctx, products); err != nil {
		return nil, usecaseProductQuery.PageInfo{}, err
	}

	pageInfo := usecaseProductQuery.PageInfo{}
	if hasMore {
		nextCursor, err := dbcursor.Encode(rows[len(rows)-1].CreatedAt, rows[len(rows)-1].ID)
		if err != nil {
			return nil, usecaseProductQuery.PageInfo{}, err
		}

		pageInfo = usecaseProductQuery.PageInfo{
			HasMore:    true,
			NextCursor: nextCursor,
		}
	}

	return products, pageInfo, nil
}

func (r *ProductQueryReader) ListCarouselItems(ctx context.Context, q usecaseProductQuery.ListCarouselQuery) ([]*usecaseProductQuery.CarouselItem, error) {
	if q.Limit <= 0 {
		return []*usecaseProductQuery.CarouselItem{}, nil
	}

	recommendedRows, err := r.listCarouselBaseRows(ctx, q.Limit, true, nil)
	if err != nil {
		return nil, err
	}

	baseRows := recommendedRows
	if len(baseRows) < q.Limit {
		remain := q.Limit - len(baseRows)

		excludeProductIDs := make([]uint, 0, len(baseRows))
		for _, row := range baseRows {
			excludeProductIDs = append(excludeProductIDs, row.ID)
		}

		newRows, err := r.listCarouselBaseRows(ctx, remain, false, excludeProductIDs)
		if err != nil {
			return nil, err
		}
		baseRows = append(baseRows, newRows...)
	}

	products := buildProductsFromRows(baseRows)
	if len(products) == 0 {
		return []*usecaseProductQuery.CarouselItem{}, nil
	}

	if err := r.fillChildren(ctx, products); err != nil {
		return nil, err
	}

	items := make([]*usecaseProductQuery.CarouselItem, 0, len(products))
	for _, product := range products {
		items = append(items, &usecaseProductQuery.CarouselItem{Product: product})
	}

	return items, nil
}

func (r *ProductQueryReader) GetProductByUUID(ctx context.Context, productUUID string) (*usecaseProductQuery.Product, error) {
	row := productBaseRow{}
	err := r.db.GetContext(
		ctx,
		&row,
		`
		SELECT
			p.id,
			p.uuid,
			p.name,
			p.description,
			p.price,
			p.is_active,
			p.is_recommend,
			c.uuid AS category_uuid,
			c.name AS category_name,
			t.uuid AS target_uuid,
			t.name AS target_name
		FROM product p
		LEFT JOIN category c ON c.uuid = p.category_uuid AND c.deleted_at IS NULL
		LEFT JOIN target t ON t.uuid = p.target_uuid AND t.deleted_at IS NULL
		WHERE p.uuid = ? AND p.deleted_at IS NULL
		`,
		productUUID,
	)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}

	products := buildProductsFromRows([]productBaseRow{row})
	if err := r.fillChildren(ctx, products); err != nil {
		return nil, err
	}

	return products[0], nil
}

func (r *ProductQueryReader) ExportProductsCSV(
	ctx context.Context,
	_ usecaseProductQuery.ExportProductsCSVQuery,
) ([]*usecaseProductQuery.ProductCSVRow, error) {
	rows := []productCSVRow{}
	query := `
		SELECT
			p.uuid,
			p.name,
			p.price,
			c.name AS category_name,
			t.name AS target_name
		FROM product p
		LEFT JOIN category c ON c.uuid = p.category_uuid AND c.deleted_at IS NULL
		LEFT JOIN target t ON t.uuid = p.target_uuid AND t.deleted_at IS NULL
		WHERE p.deleted_at IS NULL
		ORDER BY p.created_at DESC, p.id DESC
	`
	if err := r.db.SelectContext(ctx, &rows, query); err != nil {
		return nil, err
	}

	result := make([]*usecaseProductQuery.ProductCSVRow, 0, len(rows))
	for _, row := range rows {
		result = append(result, &usecaseProductQuery.ProductCSVRow{
			UUID:         row.UUID,
			Name:         row.Name,
			Price:        mysqlutil.NullInt64ToPtr(row.Price),
			CategoryName: mysqlutil.NullStringOrEmpty(row.CategoryName),
			TargetName:   mysqlutil.NullStringOrEmpty(row.TargetName),
		})
	}

	return result, nil
}

func buildProductsFromRows(rows []productBaseRow) []*usecaseProductQuery.Product {
	products := make([]*usecaseProductQuery.Product, 0, len(rows))
	for _, row := range rows {
		product := &usecaseProductQuery.Product{
			ID:          row.ID,
			UUID:        row.UUID,
			Name:        row.Name,
			Description: mysqlutil.NullStringOrEmpty(row.Description),
			Price:       mysqlutil.NullInt64ToPtr(row.Price),
			IsActive:    row.IsActive,
			IsRecommend: row.IsRecommend,
			Category: usecaseProductQuery.Classification{
				UUID: mysqlutil.NullStringOrEmpty(row.CategoryUUID),
				Name: mysqlutil.NullStringOrEmpty(row.CategoryName),
			},
			Target: usecaseProductQuery.Classification{
				UUID: mysqlutil.NullStringOrEmpty(row.TargetUUID),
				Name: mysqlutil.NullStringOrEmpty(row.TargetName),
			},
			Tags:          []usecaseProductQuery.Classification{},
			ProductImages: []usecaseProductQuery.ProductImage{},
			SiteDetails:   []usecaseProductQuery.SiteDetail{},
		}
		products = append(products, product)
	}
	return products
}

func (r *ProductQueryReader) fillChildren(ctx context.Context, products []*usecaseProductQuery.Product) error {
	if len(products) == 0 {
		return nil
	}

	productUUIDs := make([]string, 0, len(products))
	productIndex := make(map[string]int, len(products))
	for i, product := range products {
		productUUIDs = append(productUUIDs, product.UUID)
		productIndex[product.UUID] = i
	}

	tagsByProductUUID, err := r.loadTags(ctx, productUUIDs)
	if err != nil {
		return err
	}
	imagesByProductUUID, err := r.loadImages(ctx, productUUIDs)
	if err != nil {
		return err
	}
	siteDetailsByProductUUID, err := r.loadSiteDetails(ctx, productUUIDs)
	if err != nil {
		return err
	}

	for productUUID, tags := range tagsByProductUUID {
		products[productIndex[productUUID]].Tags = tags
	}
	for productUUID, images := range imagesByProductUUID {
		products[productIndex[productUUID]].ProductImages = images
	}
	for productUUID, siteDetails := range siteDetailsByProductUUID {
		products[productIndex[productUUID]].SiteDetails = siteDetails
	}

	return nil
}

func (r *ProductQueryReader) loadTags(ctx context.Context, productUUIDs []string) (map[string][]usecaseProductQuery.Classification, error) {
	query, args, err := sqlx.In(
		`SELECT
			ptt.product_uuid AS product_uuid,
			ptt.tag_uuid AS tag_uuid,
			t.name AS tag_name
			 FROM product_to_tag ptt
			 INNER JOIN tag t ON ptt.tag_uuid = t.uuid AND t.deleted_at IS NULL
			 WHERE ptt.product_uuid IN (?)
		 ORDER BY ptt.created_at ASC, ptt.tag_uuid ASC`,
		productUUIDs,
	)
	if err != nil {
		return nil, err
	}
	query = r.db.Rebind(query)

	rows := []productTagRow{}
	if err := r.db.SelectContext(ctx, &rows, query, args...); err != nil {
		return nil, err
	}

	result := make(map[string][]usecaseProductQuery.Classification, len(productUUIDs))
	for _, row := range rows {
		result[row.ProductUUID] = append(result[row.ProductUUID], usecaseProductQuery.Classification{
			UUID: row.TagUUID,
			Name: row.TagName,
		})
	}
	return result, nil
}

func (r *ProductQueryReader) loadImages(ctx context.Context, productUUIDs []string) (map[string][]usecaseProductQuery.ProductImage, error) {
	query, args, err := sqlx.In(
		`
		SELECT pi.product_uuid, pi.uuid, pi.name, pi.mime_type, pi.path, pi.display_order
		FROM product_image pi
		WHERE pi.deleted_at IS NULL AND pi.product_uuid IN (?)
		ORDER BY pi.display_order DESC, pi.id ASC
		`,
		productUUIDs,
	)
	if err != nil {
		return nil, err
	}
	query = r.db.Rebind(query)

	rows := []productImageRow{}
	if err := r.db.SelectContext(ctx, &rows, query, args...); err != nil {
		return nil, err
	}

	result := make(map[string][]usecaseProductQuery.ProductImage, len(productUUIDs))
	for _, row := range rows {
		result[row.ProductUUID] = append(result[row.ProductUUID], usecaseProductQuery.ProductImage{
			UUID:         row.UUID,
			Name:         row.Name,
			MimeType:     row.MimeType,
			Path:         row.Path,
			DisplayOrder: row.DisplayOrder,
			APIPath:      "",
		})
	}
	return result, nil
}

func (r *ProductQueryReader) loadSiteDetails(ctx context.Context, productUUIDs []string) (map[string][]usecaseProductQuery.SiteDetail, error) {
	query, args, err := sqlx.In(
		`SELECT
			sd.product_uuid AS product_uuid,
			sd.uuid,
			sd.detail_url,
			sd.sales_site_uuid AS sales_site_uuid,
			ss.name AS sales_site_name
		 FROM site_detail sd
		 INNER JOIN sales_site ss ON sd.sales_site_uuid = ss.uuid AND ss.deleted_at IS NULL
		 WHERE sd.product_uuid IN (?)
		 ORDER BY sd.detail_url ASC, sd.id ASC`,
		productUUIDs,
	)
	if err != nil {
		return nil, err
	}
	query = r.db.Rebind(query)

	rows := []productSiteDetailRow{}
	if err := r.db.SelectContext(ctx, &rows, query, args...); err != nil {
		return nil, err
	}

	result := make(map[string][]usecaseProductQuery.SiteDetail, len(productUUIDs))
	for _, row := range rows {
		result[row.ProductUUID] = append(result[row.ProductUUID], usecaseProductQuery.SiteDetail{
			UUID:      row.UUID,
			DetailURL: row.DetailURL,
			SalesSite: usecaseProductQuery.SalesSite{
				UUID: row.SalesSiteUUID,
				Name: row.SalesSiteName,
			},
		})
	}
	return result, nil
}

func (r *ProductQueryReader) listUsedCategories(ctx context.Context) ([]usecaseProductQuery.Classification, error) {
	rows := []categoryRow{}
	query := `
		SELECT c.uuid, c.name
		FROM category c
		INNER JOIN product p ON p.category_uuid = c.uuid AND p.deleted_at IS NULL
		WHERE c.deleted_at IS NULL
		GROUP BY c.id, c.uuid, c.name
		ORDER BY c.id ASC
	`
	if err := r.db.SelectContext(ctx, &rows, query); err != nil {
		return nil, err
	}

	categories := make([]usecaseProductQuery.Classification, 0, len(rows))
	for _, row := range rows {
		categories = append(categories, usecaseProductQuery.Classification{
			UUID: row.UUID,
			Name: row.Name,
		})
	}

	return categories, nil
}

func (r *ProductQueryReader) findCategoryByUUID(ctx context.Context, categoryUUID string) (usecaseProductQuery.Classification, bool, error) {
	row := categoryRow{}
	if err := r.db.GetContext(
		ctx,
		&row,
		`SELECT c.uuid, c.name FROM category c WHERE c.uuid = ? AND c.deleted_at IS NULL LIMIT 1`,
		categoryUUID,
	); err != nil {
		if err == sql.ErrNoRows {
			return usecaseProductQuery.Classification{}, false, nil
		}
		return usecaseProductQuery.Classification{}, false, err
	}

	return usecaseProductQuery.Classification{
		UUID: row.UUID,
		Name: row.Name,
	}, true, nil
}

func (r *ProductQueryReader) listCarouselBaseRows(
	ctx context.Context,
	limit int,
	recommendOnly bool,
	excludeProductIDs []uint,
) ([]productBaseRow, error) {
	if limit <= 0 {
		return []productBaseRow{}, nil
	}

	query := `
		SELECT
			p.id,
			p.uuid,
			p.name,
			p.description,
			p.price,
			p.is_active,
			p.is_recommend,
			c.uuid AS category_uuid,
			c.name AS category_name,
			t.uuid AS target_uuid,
			t.name AS target_name
		FROM product p
		LEFT JOIN category c ON c.uuid = p.category_uuid AND c.deleted_at IS NULL
		LEFT JOIN target t ON t.uuid = p.target_uuid AND t.deleted_at IS NULL
		WHERE p.deleted_at IS NULL
		  AND p.is_active = 1
		  AND EXISTS (
		      SELECT 1
		      FROM product_image pi
		      WHERE pi.product_uuid = p.uuid AND pi.deleted_at IS NULL
		  )
	`

	args := make([]any, 0, 2)
	if recommendOnly {
		query += ` AND p.is_recommend = 1`
	}
	if len(excludeProductIDs) > 0 {
		query += ` AND p.id NOT IN (?)`
		args = append(args, excludeProductIDs)
	}
	query += ` ORDER BY p.created_at DESC, p.id DESC LIMIT ?`
	args = append(args, limit)

	if len(excludeProductIDs) > 0 {
		var err error
		query, args, err = sqlx.In(query, args...)
		if err != nil {
			return nil, err
		}
	}
	query = r.db.Rebind(query)

	rows := []productBaseRow{}
	if err := r.db.SelectContext(ctx, &rows, query, args...); err != nil {
		return nil, err
	}
	return rows, nil
}
