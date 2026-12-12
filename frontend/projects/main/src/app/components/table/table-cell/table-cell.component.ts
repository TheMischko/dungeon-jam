import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { BaseTableColumnConfiguration } from '../../../models/table.model';
import { MatTooltip } from '@angular/material/tooltip';

@Component({
  selector: 'app-table-cell',
  imports: [MatTooltip],
  templateUrl: './table-cell.component.html',
  styleUrl: './table-cell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableCellComponent<T> {
  readonly config = input<BaseTableColumnConfiguration<T>>();
  readonly item = input.required<T>();
  readonly columnKey = input.required<keyof T>();

  readonly cellValue = computed(() => {
    const customValueFn = this.config()?.customValueFn;
    if (customValueFn && typeof customValueFn === 'function') {
      return customValueFn(this.item());
    }
    return this.item()[this.columnKey()];
  });

  readonly title = computed(() => {
    const value = this.cellValue();
    if (typeof value === 'string' && value.length > 50) {
      return value;
    }
    return null;
  });
}
