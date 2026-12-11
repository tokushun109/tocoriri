package uuid

import "github.com/tokushun109/tocoriri/backend/internal/shared/id"

type Generator struct{}

func NewGenerator() *Generator {
	return &Generator{}
}

func (g *Generator) New() string {
	return id.GenerateUUID()
}
