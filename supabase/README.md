# `supabase/` — Esquema PostgreSQL y Migraciones (Reserva Fase 1)

Este directorio contendrá las migraciones SQL versionadas (DDL, ENUMs, FKs, índices compuestos) y scripts *seed* para el esquema relacional:

- Catálogo y Configuración: `products`, `commission_rules`, `goals_targets`
- Adquisición, CAPI y Creativos: `ad_campaigns_ads`, `ad_metrics_daily`, `capi_events`, `web_page_metrics_daily`
- Clientes, Órdenes y Unit Economics: `customers`, `orders`, `order_items`, `customer_lta_snapshots`
- Motor de Recomendaciones: `recommendation_rules`, `recommendations_log`
