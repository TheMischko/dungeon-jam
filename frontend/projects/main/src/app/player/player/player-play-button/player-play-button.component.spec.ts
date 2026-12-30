import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PlayerPlayButtonComponent } from './player-play-button.component';
import { iconSet } from '@general/icons/icons';

const STOP_PREVIEW_DELAY_MS = 500;
const STOP_TRIGGER_HOLD_MS = 900;
const STOP_FILL_RESET_DELAY_MS = 160;

describe('PlayerPlayButtonComponent', () => {
  let component: PlayerPlayButtonComponent;
  let fixture: ComponentFixture<PlayerPlayButtonComponent>;
  let button: HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlayerPlayButtonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PlayerPlayButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    button = fixture.nativeElement.querySelector('button');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should use play icon by default', () => {
    expect(component.currentIcon()).toBe(iconSet.PlayIcon);
  });

  it('should switch icon when state changes', () => {
    fixture.componentRef.setInput('state', 'pause');
    fixture.detectChanges();
    expect(component.currentIcon()).toBe(iconSet.PauseIcon);

    fixture.componentRef.setInput('state', 'stop');
    fixture.detectChanges();
    expect(component.currentIcon()).toBe(iconSet.StopIcon);
  });

  it('should emit current state when clicked', () => {
    const clickedSpy = vi.fn();
    component.clicked.subscribe(clickedSpy);

    fixture.componentRef.setInput('state', 'pause');
    fixture.detectChanges();

    button.click();

    expect(clickedSpy).toHaveBeenCalledWith('pause');
  });

  it('should show stop icon after holding pause for preview delay', () => {
    vi.useFakeTimers();
    fixture.componentRef.setInput('state', 'pause');
    fixture.detectChanges();

    button.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    vi.advanceTimersByTime(STOP_PREVIEW_DELAY_MS);
    fixture.detectChanges();

    expect(component.currentIcon()).toBe(iconSet.StopIcon);
    expect(component.state()).toBe('stop');
    expect(component.isHoldingToStop()).toBe(true);
  });

  it('should emit fadeToStop and keep stop state when hold continues until filled', () => {
    vi.useFakeTimers();
    const clickedSpy = vi.fn();
    component.clicked.subscribe(clickedSpy);

    fixture.componentRef.setInput('state', 'pause');
    fixture.detectChanges();

    button.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    vi.advanceTimersByTime(STOP_PREVIEW_DELAY_MS + STOP_TRIGGER_HOLD_MS);
    fixture.detectChanges();

    expect(clickedSpy).toHaveBeenCalledWith('fadeToStop');
    expect(component.state()).toBe('stop');
    expect(component.stopFillProgress()).toBe(1);

    vi.advanceTimersByTime(STOP_FILL_RESET_DELAY_MS);
    fixture.detectChanges();
    expect(component.stopFillProgress()).toBe(0);
  });

  it('should restore pause state when hold is released before stop trigger', () => {
    vi.useFakeTimers();

    fixture.componentRef.setInput('state', 'pause');
    fixture.detectChanges();

    button.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    vi.advanceTimersByTime(STOP_PREVIEW_DELAY_MS + 200);
    fixture.detectChanges();

    button.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    fixture.detectChanges();

    expect(component.state()).toBe('pause');
    expect(component.isHoldingToStop()).toBe(false);
    expect(component.stopFillProgress()).toBe(0);
  });
});
