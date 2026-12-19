-- ============================================================================
-- EntonGrowth — Migración 0002: Branding y Dinamismo de Inicio por Empresa
-- ============================================================================

ALTER TABLE tenants ADD COLUMN logo_url TEXT;
ALTER TABLE tenants ADD COLUMN brand_primary TEXT NOT NULL DEFAULT '#6366f1';
ALTER TABLE tenants ADD COLUMN brand_secondary TEXT NOT NULL DEFAULT '#8b5cf6';
ALTER TABLE tenants ADD COLUMN login_motion TEXT NOT NULL DEFAULT 'diagonal-beams'
  CHECK (login_motion IN ('aurora', 'pulse-grid', 'floating-orbs', 'diagonal-beams'));
ALTER TABLE tenants ADD COLUMN tagline TEXT NOT NULL DEFAULT 'Control inteligente de ventas y publicidad';
ALTER TABLE tenants ADD COLUMN email_domain TEXT;

UPDATE tenants SET
  brand_primary = '#a855f7',
  brand_secondary = '#ec4899',
  login_motion = 'aurora',
  tagline = 'Analítica de belleza y crecimiento sostenible',
  email_domain = 'lumiaskincare.com'
WHERE id = 'tenant-lumia';

UPDATE tenants SET
  brand_primary = '#10b981',
  brand_secondary = '#06b6d4',
  login_motion = 'pulse-grid',
  tagline = 'Rendimiento comercial y ventas en tiempo real',
  email_domain = 'fitcore.com'
WHERE id = 'tenant-fitcore';

UPDATE tenants SET
  brand_primary = '#f59e0b',
  brand_secondary = '#f97316',
  login_motion = 'floating-orbs',
  tagline = 'Cada pedido impulsa tu marca de hogar',
  email_domain = 'casanube.pe'
WHERE id = 'tenant-casanube';

UPDATE tenants SET
  brand_primary = '#d97706',
  brand_secondary = '#9f1239',
  login_motion = 'diagonal-beams',
  tagline = 'Origen, calidad y rentabilidad en cada taza',
  email_domain = 'borealcafe.com'
WHERE id = 'tenant-boreal';
