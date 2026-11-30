# BarStock — frontend experience

## Product experience
The product name is **BarStock**. Reposition the generic stock dashboard as a bar operations workspace.

## Language and navigation
Replace buffet-specific copy such as "Merkez Büfe", "Büfendeki ürünler" and "BüfeStock'a hoşgeldin" with BarStock and bar language:
- BarStock
- Bar operasyonları
- Bar envanteri
- Bar ürünleri
- Depo ve bar stokları

Suggested navigation:
1. Genel Bakış
2. Envanter
3. Menü ve Reçeteler
4. Mal Kabul
5. Transferler
6. Sayım ve Fire
7. Raporlar
8. Ayarlar

Do not retain the generic product/category pages as the final information architecture without adapting their workflows.

## Core screens

### Overview
Current stock value and low-stock alerts; top consumed ingredients only when consumption data supports it; waste/spillage and count variance; recent receipts/transfers; location selector (initially warehouse/bar).

### Inventory
Separate ingredient and sellable menu item filters. Show base quantity and optional packaging equivalent. Product detail includes base unit, packaging hierarchy, cost per base unit, minimum level, stock by location and movement history.

### Menu and recipes
Create cocktails/mocktails/menu items separately from ingredients. Add recipe lines in ML/G/PCS. Support serving variants (single/double, 30/45/60 ml). Show theoretical cost per serving. Warn when ingredients are unavailable; never silently save an invalid recipe.

### Receiving
Purchase packaging unit and expected vs received quantities. Only actual received amount increases stock. Capture supplier, invoice, unit cost and optional expiry/batch.

### Transfers
Warehouse to bar for MVP; later bar-station to bar-station. Preview available source quantity and require distinct source/destination.

### Counts and waste
Expected vs actual count with explicit difference. Dedicated waste/spillage, breakage and staff-consumption actions. Capture reason and actor once session auth is implemented.

### Reports
Stock value and low-stock; recipe cost and theoretical consumption; actual vs theoretical variance; waste and staff consumption; purchase cost history.

## Visual direction
Retain the clean, modern dashboard foundation but replace buffet-themed language and sample data with a restrained bar/hospitality identity. Use dark charcoal/ink surfaces with warm brass/copper accents sparingly, balanced by clear neutral surfaces for data-heavy tables. Use real bar terminology and units; avoid decorative cocktail imagery that reduces operational readability. Tablet workflows behind the bar are a first-class requirement.

## UX constraints
- Make ML/G/PCS visible; never hide the underlying base quantity.
- Clearly distinguish ingredient inventory from sellable menu items.
- Confirm irreversible stock mutations and show precise success/failure messages.
- Do not present demo data as live data; label disconnected/demo state explicitly.
- Do not show sales, margin or consumption analytics until backend source data supports them.

## Implementation order
1. Update labels, navigation and information architecture.
2. Adapt catalog forms and lists to ingredient/menu item kinds.
3. Add menu/recipe and serving-size experience.
4. Add waste/spillage/staff-consumption workflows.
5. Adapt dashboard and reports to supported backend metrics.
6. Run tablet-focused QA and accessibility checks.

## Naming and rollout
Use **BarStock** consistently in page titles, navigation, login/registration, empty states, notifications and product-facing documentation. Existing repository names and Railway service URLs are deployment identifiers, not user-facing brand copy; keep them unchanged until a separately coordinated rename.
