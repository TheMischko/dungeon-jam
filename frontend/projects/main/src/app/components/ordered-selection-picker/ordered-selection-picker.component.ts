import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from '@angular/core';
import { MatCheckbox } from '@angular/material/checkbox';
import { actionsIconSet } from '@general/icons/icons';
import { LucideDynamicIcon } from '@lucide/angular';

function defaultLabelFn<T>(item: T): string {
  if (item && typeof item === 'object' && 'name' in item) {
    return String((item as { name: unknown }).name ?? '');
  }
  return String(item ?? '');
}

function defaultTrackByFn<T>(item: T): unknown {
  if (item && typeof item === 'object' && 'id' in item) {
    return (item as { id: unknown }).id;
  }
  return item;
}

@Component({
  selector: 'app-ordered-selection-picker',
  imports: [
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    MatCheckbox,
    LucideDynamicIcon,
  ],
  templateUrl: './ordered-selection-picker.component.html',
  styleUrl: './ordered-selection-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderedSelectionPickerComponent<T> {
  readonly selection = model<T[]>([]);
  readonly labelFn = input<(item: T) => string>(defaultLabelFn);
  readonly trackByFn = input<(item: T) => unknown>(defaultTrackByFn);

  readonly DragIcon = actionsIconSet.DragIcon;

  protected unselect(item: T): void {
    const trackBy = this.trackByFn();
    const itemKey = trackBy(item);
    this.selection.update((current) =>
      current.filter((entry) => trackBy(entry) !== itemKey)
    );
  }

  protected reorder(event: CdkDragDrop<T, unknown>): void {
    if (event.previousIndex === event.currentIndex) {
      return;
    }
    this.selection.update((current) => {
      const updated = [...current];
      moveItemInArray(updated, event.previousIndex, event.currentIndex);
      return updated;
    });
  }
}
