import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GridItemComponent } from './grid-item.component';
import { iconSet } from '@general/icons/icons';
import {
  BigSizeGridItemConfig,
  SmallSizeGridItemConfig,
} from '../../../models/grid.model';

describe('GridItemComponent', () => {
  let component: GridItemComponent<unknown>;
  let fixture: ComponentFixture<GridItemComponent<unknown>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GridItemComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GridItemComponent<unknown>);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('title', 'Test Title');
    fixture.componentRef.setInput('noImageIcon', iconSet.TracksIcon);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('constrains properties width to imageSize, scales tag font size, and omits empty tags container', () => {
    fixture.componentRef.setInput('sizeConfig', SmallSizeGridItemConfig);
    fixture.componentRef.setInput('tags', []);
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    const propertiesEl = hostEl.querySelector('.properties') as HTMLElement;
    expect(propertiesEl.style.width).toBe('100px');
    expect(hostEl.querySelector('.tags')).toBeNull();

    fixture.componentRef.setInput('tags', [
      { title: 'settlement' },
      { title: 'folk' },
    ]);
    fixture.detectChanges();

    const tagsEl = hostEl.querySelector('.tags') as HTMLElement;
    expect(tagsEl).not.toBeNull();
    expect(tagsEl.style.fontSize).toBe('10px');

    fixture.componentRef.setInput('sizeConfig', BigSizeGridItemConfig);
    fixture.detectChanges();
    expect(propertiesEl.style.width).toBe('175px');
    expect(tagsEl.style.fontSize).toBe('12px');
  });
});
