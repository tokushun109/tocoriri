package repository

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/jmoiron/sqlx"

	"github.com/tokushun109/tocoriri/backend/internal/domain/primitive"
	domain "github.com/tokushun109/tocoriri/backend/internal/domain/tag"
)

type TagRepository struct {
	db *sqlx.DB
}

func NewTagRepository(db *sqlx.DB) *TagRepository {
	return &TagRepository{db: db}
}

func (r *TagRepository) Create(ctx context.Context, t *domain.Tag) (*domain.Tag, error) {
	res, err := getExecutor(ctx, r.db).ExecContext(
		ctx,
		`INSERT INTO tag (uuid, name, created_at, updated_at) VALUES (?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
		t.UUID().Value(), t.Name().Value(),
	)
	if err != nil {
		if isDuplicateEntryError(err) {
			return nil, domain.ErrNameDuplicated
		}
		return nil, err
	}

	lastID, err := res.LastInsertId()
	if err != nil {
		return nil, err
	}

	created, err := domain.Rebuild(uint(lastID), t.UUID().Value(), t.Name().Value())
	if err != nil {
		return nil, fmt.Errorf("invalid tag row: %w", err)
	}
	return created, nil
}

func (r *TagRepository) FindAll(ctx context.Context) ([]*domain.Tag, error) {
	type row struct {
		ID   uint   `db:"id"`
		UUID string `db:"uuid"`
		Name string `db:"name"`
	}
	var rows []row
	if err := getExecutor(ctx, r.db).SelectContext(ctx, &rows, `SELECT id, uuid, name FROM tag WHERE deleted_at IS NULL`); err != nil {
		return nil, err
	}
	res := make([]*domain.Tag, 0, len(rows))
	for _, r := range rows {
		t, err := toDomainTag(r.ID, r.UUID, r.Name)
		if err != nil {
			return nil, err
		}
		res = append(res, t)
	}
	return res, nil
}

func (r *TagRepository) FindByName(ctx context.Context, name domain.TagName) (*domain.Tag, error) {
	type row struct {
		ID   uint   `db:"id"`
		UUID string `db:"uuid"`
		Name string `db:"name"`
	}
	var rrow row
	if err := getExecutor(ctx, r.db).GetContext(ctx, &rrow, `SELECT id, uuid, name FROM tag WHERE active_name = ? LIMIT 1`, name.Value()); err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}
	return toDomainTag(rrow.ID, rrow.UUID, rrow.Name)
}

func (r *TagRepository) FindByUUID(ctx context.Context, uuid primitive.UUID) (*domain.Tag, error) {
	type row struct {
		ID   uint   `db:"id"`
		UUID string `db:"uuid"`
		Name string `db:"name"`
	}
	var rrow row
	if err := getExecutor(ctx, r.db).GetContext(ctx, &rrow, `SELECT id, uuid, name FROM tag WHERE uuid = ? AND deleted_at IS NULL`, uuid.Value()); err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}
	return toDomainTag(rrow.ID, rrow.UUID, rrow.Name)
}

func (r *TagRepository) FindByUUIDs(ctx context.Context, uuids []primitive.UUID) ([]*domain.Tag, error) {
	if len(uuids) == 0 {
		return []*domain.Tag{}, nil
	}

	values := make([]string, 0, len(uuids))
	for _, uuid := range uuids {
		values = append(values, uuid.Value())
	}

	query, args, err := sqlx.In(`SELECT id, uuid, name FROM tag WHERE uuid IN (?) AND deleted_at IS NULL`, values)
	if err != nil {
		return nil, err
	}

	type row struct {
		ID   uint   `db:"id"`
		UUID string `db:"uuid"`
		Name string `db:"name"`
	}
	var rows []row
	if err := getExecutor(ctx, r.db).SelectContext(ctx, &rows, query, args...); err != nil {
		return nil, err
	}

	res := make([]*domain.Tag, 0, len(rows))
	for _, rrow := range rows {
		tag, err := toDomainTag(rrow.ID, rrow.UUID, rrow.Name)
		if err != nil {
			return nil, err
		}
		res = append(res, tag)
	}
	return res, nil
}

func (r *TagRepository) ExistsByName(ctx context.Context, name domain.TagName) (bool, error) {
	var count int64
	if err := getExecutor(ctx, r.db).GetContext(ctx, &count, `SELECT COUNT(1) FROM tag WHERE active_name = ?`, name.Value()); err != nil {
		return false, err
	}
	return count > 0, nil
}

func (r *TagRepository) Update(ctx context.Context, t *domain.Tag) (bool, error) {
	res, err := getExecutor(ctx, r.db).ExecContext(
		ctx,
		`UPDATE tag SET name = ?, updated_at = UTC_TIMESTAMP() WHERE uuid = ? AND deleted_at IS NULL`,
		t.Name().Value(),
		t.UUID().Value(),
	)
	if err != nil {
		if isDuplicateEntryError(err) {
			return false, domain.ErrNameDuplicated
		}
		return false, err
	}
	affected, err := res.RowsAffected()
	if err != nil {
		return false, err
	}
	return affected > 0, nil
}

func (r *TagRepository) Delete(ctx context.Context, uuid primitive.UUID) (bool, error) {
	executor := getExecutor(ctx, r.db)

	if _, err := executor.ExecContext(
		ctx,
		`DELETE FROM product_to_tag
		 WHERE tag_uuid = ?`,
		uuid.Value(),
	); err != nil {
		return false, err
	}

	res, err := executor.ExecContext(ctx, `UPDATE tag SET deleted_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP() WHERE uuid = ? AND deleted_at IS NULL`, uuid.Value())
	if err != nil {
		return false, err
	}
	affected, err := res.RowsAffected()
	if err != nil {
		return false, err
	}
	return affected > 0, nil
}

func toDomainTag(id uint, uuidStr, nameStr string) (*domain.Tag, error) {
	tag, err := domain.Rebuild(id, uuidStr, nameStr)
	if err != nil {
		return nil, fmt.Errorf("invalid tag row: %w", err)
	}
	return tag, nil
}
