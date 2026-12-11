package user

import (
	"context"

	"github.com/tokushun109/tocoriri/backend/internal/domain/primitive"
)

type Repository interface {
	FindByEmail(ctx context.Context, email primitive.Email) (*User, error)
	FindByUUID(ctx context.Context, uuid primitive.UUID) (*User, error)
	FindContactNotificationUsers(ctx context.Context) ([]*ContactNotificationUser, error)
}
