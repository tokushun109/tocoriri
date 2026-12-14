package router

import (
	"net/http"

	"github.com/gorilla/mux"
	"github.com/tokushun109/tocoriri/backend/internal/interface/http/handler"
	"github.com/tokushun109/tocoriri/backend/internal/interface/http/middleware"
	"github.com/tokushun109/tocoriri/backend/internal/usecase/audit"
)

func NewRouter(
	healthHandler *handler.HealthHandler,
	categoryHandler *handler.CategoryHandler,
	targetHandler *handler.TargetHandler,
	tagHandler *handler.TagHandler,
	snsHandler *handler.SnsHandler,
	salesSiteHandler *handler.SalesSiteHandler,
	skillMarketHandler *handler.SkillMarketHandler,
	creatorHandler *handler.CreatorHandler,
	contactHandler *handler.ContactHandler,
	productHandler *handler.ProductHandler,
	productImageHandler *handler.ProductImageHandler,
	userHandler *handler.UserHandler,
	auth *middleware.AuthMiddleware,
	admin *middleware.AdminMiddleware,
	origin *middleware.OriginMiddleware,
	logging func(http.Handler) http.Handler,
	cors func(http.Handler) http.Handler,
	store audit.Recorder,
) http.Handler {
	r := mux.NewRouter().StrictSlash(true)
	r.Use(logging)
	observe := func(h http.Handler) http.Handler { return middleware.Observe(store, h) }
	requireAdmin := func(hf http.HandlerFunc) http.Handler {
		return observe(auth.RequireSession(origin.RequireTrustedOrigin(admin.RequireAdmin(http.HandlerFunc(hf)))))
	}

	// health check
	r.HandleFunc("/api/health_check", healthHandler.Check).Methods(http.MethodGet)

	// category
	r.HandleFunc("/api/category", categoryHandler.List).Methods(http.MethodGet)
	r.Handle("/api/category", requireAdmin(categoryHandler.Create)).Methods(http.MethodPost)
	r.Handle("/api/category/{category_uuid}", requireAdmin(categoryHandler.Update)).Methods(http.MethodPut)
	r.Handle("/api/category/{category_uuid}", requireAdmin(categoryHandler.Delete)).Methods(http.MethodDelete)

	// target
	r.HandleFunc("/api/target", targetHandler.List).Methods(http.MethodGet)
	r.Handle("/api/target", requireAdmin(targetHandler.Create)).Methods(http.MethodPost)
	r.Handle("/api/target/{target_uuid}", requireAdmin(targetHandler.Update)).Methods(http.MethodPut)
	r.Handle("/api/target/{target_uuid}", requireAdmin(targetHandler.Delete)).Methods(http.MethodDelete)

	// tag
	r.HandleFunc("/api/tag", tagHandler.List).Methods(http.MethodGet)
	r.Handle("/api/tag", requireAdmin(tagHandler.Create)).Methods(http.MethodPost)
	r.Handle("/api/tag/{tag_uuid}", requireAdmin(tagHandler.Update)).Methods(http.MethodPut)
	r.Handle("/api/tag/{tag_uuid}", requireAdmin(tagHandler.Delete)).Methods(http.MethodDelete)

	// sns
	r.HandleFunc("/api/sns", snsHandler.List).Methods(http.MethodGet)
	r.Handle("/api/sns", requireAdmin(snsHandler.Create)).Methods(http.MethodPost)
	r.Handle("/api/sns/{sns_uuid}", requireAdmin(snsHandler.Update)).Methods(http.MethodPut)
	r.Handle("/api/sns/{sns_uuid}", requireAdmin(snsHandler.Delete)).Methods(http.MethodDelete)

	// sales site
	r.HandleFunc("/api/sales_site", salesSiteHandler.List).Methods(http.MethodGet)
	r.Handle("/api/sales_site", requireAdmin(salesSiteHandler.Create)).Methods(http.MethodPost)
	r.Handle("/api/sales_site/{sales_site_uuid}", requireAdmin(salesSiteHandler.Update)).Methods(http.MethodPut)
	r.Handle("/api/sales_site/{sales_site_uuid}", requireAdmin(salesSiteHandler.Delete)).Methods(http.MethodDelete)

	// skill market
	r.HandleFunc("/api/skill_market", skillMarketHandler.List).Methods(http.MethodGet)
	r.Handle("/api/skill_market", requireAdmin(skillMarketHandler.Create)).Methods(http.MethodPost)
	r.Handle("/api/skill_market/{skill_market_uuid}", requireAdmin(skillMarketHandler.Update)).Methods(http.MethodPut)
	r.Handle("/api/skill_market/{skill_market_uuid}", requireAdmin(skillMarketHandler.Delete)).Methods(http.MethodDelete)

	// creator
	r.HandleFunc("/api/creator", creatorHandler.Get).Methods(http.MethodGet)
	r.Handle("/api/creator", requireAdmin(creatorHandler.Update)).Methods(http.MethodPut)
	r.Handle("/api/creator/logo", requireAdmin(creatorHandler.UpdateLogo)).Methods(http.MethodPut)
	r.HandleFunc("/api/creator/logo/{logo_file}/blob", creatorHandler.GetLogoBlob).Methods(http.MethodGet)

	// product
	r.HandleFunc("/api/carousel_image", productHandler.ListCarousel).Methods(http.MethodGet)
	r.HandleFunc("/api/category/product", productHandler.ListByCategory).Methods(http.MethodGet)
	r.Handle("/api/product", requireAdmin(productHandler.List)).Methods(http.MethodGet)
	r.Handle("/api/product/{product_uuid}", observe(auth.OptionalSession(http.HandlerFunc(productHandler.Get)))).Methods(http.MethodGet)
	r.Handle("/api/product", requireAdmin(productHandler.Create)).Methods(http.MethodPost)
	r.Handle("/api/product/duplicate", requireAdmin(productHandler.Duplicate)).Methods(http.MethodPost)
	r.Handle("/api/product/{product_uuid}", requireAdmin(productHandler.Update)).Methods(http.MethodPut)
	r.Handle("/api/product/{product_uuid}", requireAdmin(productHandler.Delete)).Methods(http.MethodDelete)
	r.Handle("/api/csv/product", requireAdmin(productHandler.ExportCSV)).Methods(http.MethodGet)
	r.Handle("/api/csv/product", requireAdmin(productHandler.UploadCSV)).Methods(http.MethodPost)

	// product image
	r.HandleFunc("/api/product_image/{product_image_uuid}/blob", productImageHandler.GetBlob).Methods(http.MethodGet)
	r.Handle("/api/product/{product_uuid}/product_image", requireAdmin(productImageHandler.Create)).Methods(http.MethodPost)
	r.Handle("/api/product/{product_uuid}/product_image/{product_image_uuid}", requireAdmin(productImageHandler.Delete)).Methods(http.MethodDelete)

	// contact
	r.Handle("/api/contact", requireAdmin(contactHandler.List)).Methods(http.MethodGet)
	r.Handle("/api/contact", http.HandlerFunc(contactHandler.Create)).Methods(http.MethodPost)

	// user
	r.Handle("/api/user/me", auth.RequireSession(http.HandlerFunc(userHandler.GetCurrentUser))).Methods(http.MethodGet)
	r.Handle("/api/user/login", observe(http.HandlerFunc(userHandler.Login))).Methods(http.MethodPost)
	r.Handle("/api/user/logout", observe(auth.RequireSession(origin.RequireTrustedOrigin(http.HandlerFunc(userHandler.Logout))))).Methods(http.MethodPost)

	return cors(r)
}
