import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export type BaseUnit = 'ML' | 'G' | 'PCS';

export interface CategoryDto {
  id: number;
  name: string;
}

export interface PackagingUnitDto {
  id?: number;
  code: string;
  label: string;
  factorToBase: number;
}

export interface ProductDto {
  id: number;
  sku: string;
  name: string;
  categoryId: number | null;
  category: string | null;
  baseUnit: BaseUnit;
  minStockBase: number;
  costPerBaseUnitEur: number;
  totalStockBase: number;
}

export interface ProductCreateRequest {
  sku: string;
  name: string;
  categoryId: number | null;
  baseUnit: BaseUnit;
  minStockBase: number;
  costPerBaseUnitEur: number;
  initialStockBase: number;
  initialLocationCode: 'WAREHOUSE' | 'BAR';
  packagingUnits: PackagingUnitDto[];
}

@Injectable({ providedIn: 'root' })
export class InventoryApiService {
  private readonly http = inject(HttpClient);

  getCategories(): Observable<CategoryDto[]> {
    return this.http.get<CategoryDto[]>('/api/categories');
  }

  createCategory(name: string): Observable<CategoryDto> {
    return this.http.post<CategoryDto>('/api/categories', { name });
  }

  getProducts(): Observable<ProductDto[]> {
    return this.http.get<ProductDto[]>('/api/products');
  }

  createProduct(request: ProductCreateRequest): Observable<ProductDto> {
    return this.http.post<ProductDto>('/api/products', request);
  }

  getPackagingUnits(productId: number): Observable<PackagingUnitDto[]> {\n    return this.http.get<PackagingUnitDto[]>(`/api/products/${productId}/packaging-units`);\n  }\n\n  getStock() {
    return this.http.get<Array<{
      productId: number;
      sku: string;
      name: string;
      baseUnit: BaseUnit;
      locationCode: 'WAREHOUSE' | 'BAR';
      locationName: string;
      quantityBase: number;
      minimumStockBase: number;
    }>>('/api/stock');
  }

  receiveInvoice(request: unknown) {
    return this.http.post('/api/receipts', request);
  }

  transferStock(request: unknown) {
    return this.http.post('/api/transfers', request);
  }

  startCount(locationCode: 'WAREHOUSE' | 'BAR' = 'BAR') {
    return this.http.post('/api/counts', null, { params: { locationCode } });
  }

  completeCount(countId: number, items: Array<{ productId: number; countedBase: number }>) {
    return this.http.post(`/api/counts/${countId}/complete`, { items });
  }

  saveRecipe(productId: number, items: Array<{ ingredientProductId: number; quantityBase: number }>) {
    return this.http.put(`/api/products/${productId}/recipe`, { items });
  }

  recordSale(saleProductId: number, quantity: number, locationCode: 'BAR' | 'WAREHOUSE' = 'BAR') {
    return this.http.post('/api/sales', { saleProductId, quantity, locationCode });
  }
}
