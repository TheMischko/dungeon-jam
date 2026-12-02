import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { vi } from 'vitest';
import { SoundEffect } from '@shared/models/sound-effect.model';
import { SoundEffectEditModalComponent } from './sound-effect-edit-modal.component';
import { TagApiService } from '@general/services/tag-api.service';
import { of } from 'rxjs';

describe('SoundEffectEditModalComponent', () => {
  let fixture: ComponentFixture<SoundEffectEditModalComponent>;
  let closeSpy: ReturnType<typeof vi.fn>;
  let tagApiService: TagApiService;

  const mockSoundEffect: SoundEffect = {
    id: 'sfx-1',
    name: 'Thunder',
    url: 'C:/audio/thunder.mp3',
    duration: 5,
    tags: [],
  };

  beforeEach(async () => {
    closeSpy = vi.fn();
    await TestBed.configureTestingModule({
      imports: [SoundEffectEditModalComponent],
      providers: [
        { provide: MatDialogRef, useValue: { close: closeSpy } },
        { provide: MAT_DIALOG_DATA, useValue: mockSoundEffect },
      ],
    }).compileComponents();

    tagApiService = TestBed.inject(TagApiService);
    vi.spyOn(tagApiService, 'clearOrphanedTags').mockReturnValue(of(0));
    vi.spyOn(tagApiService, 'getAllTags').mockReturnValue(of([]));
    vi.spyOn(tagApiService, 'getTagSuggestion').mockReturnValue(of([]));
    vi.spyOn(tagApiService, 'insertTag').mockImplementation((tag) =>
      of({ id: 'new-tag-id-1', title: tag.title })
    );

    fixture = TestBed.createComponent(SoundEffectEditModalComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('saves newly created tag when typing in tag input, pressing Enter, and clicking Save', async () => {
    const input: HTMLInputElement =
      fixture.nativeElement.querySelector('input.tag-input');
    expect(input).toBeTruthy();

    input.value = 'stormy';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      })
    );

    await fixture.whenStable();
    fixture.detectChanges();

    const saveBtn: HTMLButtonElement = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find((b) => b.textContent?.includes('Save'))!;
    saveBtn.click();

    expect(closeSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'update',
        data: expect.objectContaining({
          tags: ['new-tag-id-1'],
        }),
      })
    );
  });
});
