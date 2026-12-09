import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TrackSelectEditorModalComponent } from './track-select-editor-modal.component';

describe('TrackSelectEditorModalComponent', () => {
  let component: TrackSelectEditorModalComponent;
  let fixture: ComponentFixture<TrackSelectEditorModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrackSelectEditorModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TrackSelectEditorModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
