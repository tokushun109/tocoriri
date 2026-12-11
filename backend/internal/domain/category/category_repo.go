package category

import (
	"context"

	"github.com/tokushun109/tocoriri/backend/internal/domain/primitive"
)

type Repository interface {
	Create(ctx context.Context, c *Category) (*Category, error)
	FindAll(ctx context.Context) ([]*Category, error)
	FindUsed(ctx context.Context) ([]*Category, error)
	FindByUUID(ctx context.Context, uuid primitive.UUID) (*Category, error)
	FindByName(ctx context.Context, name CategoryName) (*Category, error)
	ExistsByName(ctx context.Context, name CategoryName) (bool, error)
	Update(ctx context.Context, c *Category) (bool, error)
	Delete(ctx context.Context, uuid primitive.UUID) (bool, error)
}
