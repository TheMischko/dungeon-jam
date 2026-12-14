import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { OrderedSelectionPickerComponent } from './ordered-selection-picker.component';

interface TestItem {
  id: string;
  name: string;
}

describe('OrderedSelectionPickerComponent', () => {
  let component: OrderedSelectionPickerComponent<TestItem>;
  let fixture: ComponentFixture<OrderedSelectionPickerComponent<TestItem>>;

  const items: TestItem[] = [
    { id: '1', name: 'First' },
    { id: '2', name: 'Second' },
    { id: '3', name: 'Third' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrderedSelectionPickerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(
      OrderedSelectionPickerComponent<TestItem>
    );
    component = fixture.componentInstance;
    fixture.componentRef.setInput('selection', [...items]);
    fixture.detectChanges();
  });

  it('should render selected items in order', () => {
    const labels = fixture.debugElement
      .queryAll(By.css('.item-label'))
      .map((el) => el.nativeElement.textContent.trim());
    const orders = fixture.debugElement
      .queryAll(By.css('.order-number'))
      .map((el) => el.nativeElement.textContent.trim());

    expect(labels).toEqual(['First', 'Second', 'Third']);
    expect(orders).toEqual(['1', '2', '3']);
  });

  it('should unselect an item when its checkbox changes', () => {
    const checkboxes = fixture.debugElement.queryAll(By.css('mat-checkbox'));
    checkboxes[1].triggerEventHandler('change', { checked: false });
    fixture.detectChanges();

    expect(component.selection()).toEqual([items[0], items[2]]);
  });

  it('should reorder items on drop', () => {
    const dropList = fixture.debugElement.query(By.css('.selected-items'));
    dropList.triggerEventHandler('cdkDropListDropped', {
      previousIndex: 0,
      currentIndex: 2,
    } as CdkDragDrop<TestItem, unknown>);
    fixture.detectChanges();

    expect(component.selection()).toEqual([items[1], items[2], items[0]]);
  });

  it('should support custom labelFn and trackByFn', () => {
    fixture.componentRef.setInput(
      'labelFn',
      (item: TestItem) => `Item: ${item.name}`
    );
    fixture.componentRef.setInput('trackByFn', (item: TestItem) => item.id);
    fixture.detectChanges();

    const labels = fixture.debugElement
      .queryAll(By.css('.item-label'))
      .map((el) => el.nativeElement.textContent.trim());
    expect(labels).toEqual(['Item: First', 'Item: Second', 'Item: Third']);
  });
});
