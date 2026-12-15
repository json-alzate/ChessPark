import { Pipe, PipeTransform } from '@angular/core';

import { formatCookies } from '../campaign/runner-economy';

/** Galletas en corto: 950, 1.2k, 12k, 1.5M (las galletas se acumulan y pueden ser muchas). */
@Pipe({ name: 'cookies', standalone: true })
export class CookiesPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatCookies(value ?? 0);
  }
}
