package presenter

import (
	domain "github.com/tokushun109/tocoriri/backend/internal/domain/target"
	"github.com/tokushun109/tocoriri/backend/internal/interface/http/response"
)

func ToTargetResponse(t *domain.Target) *response.TargetResponse {
	return &response.TargetResponse{
		UUID: t.UUID().Value(),
		Name: t.Name().Value(),
	}
}

func ToTargetResponses(list []*domain.Target) []*response.TargetResponse {
	res := make([]*response.TargetResponse, 0, len(list))
	for _, t := range list {
		res = append(res, ToTargetResponse(t))
	}
	return res
}
