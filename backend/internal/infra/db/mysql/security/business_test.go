package security

import (
	"context"
	"testing"

	"github.com/google/uuid"
	"github.com/tokushun109/tocoriri/backend/internal/infra/db/mysql"
	"github.com/tokushun109/tocoriri/backend/internal/infra/db/mysql/repository"
	"github.com/tokushun109/tocoriri/backend/internal/usecase"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/product"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/product/command"
)

type imageStorage struct {
	usecase.Storage
	deleted int
}

func (f *imageStorage) Delete(context.Context, string) error { f.deleted++; return nil }

func TestBusinessRollback(t *testing.T) {
	db := testDB(t)
	db.MustExec(`CREATE TABLE product(id INT AUTO_INCREMENT PRIMARY KEY,uuid CHAR(36) UNIQUE,name VARCHAR(100),description TEXT,price INT,is_active BOOL,is_recommend BOOL,category_uuid CHAR(36),target_uuid CHAR(36),updated_at DATETIME,deleted_at DATETIME);
 CREATE TABLE product_image(id INT AUTO_INCREMENT PRIMARY KEY,uuid CHAR(36),name VARCHAR(100),mime_type VARCHAR(64),path VARCHAR(100),display_order INT,product_uuid CHAR(36),updated_at DATETIME,deleted_at DATETIME);
 CREATE TABLE product_to_tag(product_uuid CHAR(36));
 CREATE TABLE site_detail(product_uuid CHAR(36));`)
	defer db.MustExec("DROP TABLE product,product_image,product_to_tag,site_detail")
	a, b := uuid.NewString(), uuid.NewString()
	db.MustExec("INSERT INTO product(uuid,name,price,is_active,is_recommend) VALUES (?,'original',500,true,false),(?,'original',500,true,false)", a, b)
	db.MustExec("INSERT INTO product_image(uuid,name,mime_type,path,display_order,product_uuid) VALUES (?,'photo.jpg','image/jpeg','photo.jpg',1,?)", uuid.NewString(), a)
	tx, err := mysql.NewTxManager(db)
	must(t, err)
	storage := &imageStorage{}
	svc := command.New(repository.NewProductRepository(db), repository.NewProductImageRepository(db), repository.NewSiteDetailRepository(db), nil, nil, nil, nil, nil, storage, nil, tx)
	s := &Store{DB: db}
	rows := []product.ProductCSVInputRow{{UUID: a, Name: "first"}, {UUID: b, Name: "second"}}
	csv, _ := audit.Start(context.Background(), s, audit.Import)
	del, op := audit.Start(context.Background(), s, audit.Delete)
	op.Target = a
	db.MustExec("DELETE FROM security_cursor WHERE name='write'")
	if svc.UploadCSV(csv, rows) == nil || svc.Delete(del, a) == nil {
		t.Fatal("write succeeded without audit")
	}
	var count int
	must(t, db.Get(&count, "SELECT COUNT(*) FROM product WHERE name='original' AND deleted_at IS NULL"))
	if count != 2 || storage.deleted != 0 {
		t.Fatal("unexpected partial update or storage deletion")
	}
	db.MustExec("INSERT INTO security_cursor(name) VALUES('write')")
	must(t, svc.UploadCSV(csv, rows))
	must(t, svc.Delete(del, a))
	must(t, db.Get(&count, "SELECT amount FROM security_events WHERE action=?", audit.Import))
	if count != 2 || storage.deleted != 1 {
		t.Fatal("expected two updates then one image deletion")
	}
}
