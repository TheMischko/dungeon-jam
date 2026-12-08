import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SoundEffectStore } from '@general/stores/sound-effect.store';
import { QueryRequest } from '@shared/models/request.model';
import { SoundEffect } from '@shared/models/sound-effect.model';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { SelectSoundEffectsSelection } from './select-sound-effects-modal.types';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { SoundEffectsDisplayComponent } from '../../components/sound-effects-display/sound-effects-display.component';
import { SignalPaginationService } from '@general/services/signal-pagination.service';
import {
  DEFAULT_PAGE_SIZE,
  DEFAULT_PAGINATION_PAGES,
  PaginationConfig,
} from '../../../../models/pagination.model';
import { PageEvent } from '@angular/material/paginator';
import { SoundEffectsPlayerService } from '../../../../services/sound-effects-player.service';
import { firstValueFrom, take } from 'rxjs';
import { UiPreferencesApiService } from '@general';
import {
  UiPreferences,
  UiPreferencesKey,
} from '@shared/models/ui-preferences.model';

@Component({
  selector: 'app-select-sound-effects-modal',
  imports: [FormsModule, MatButton, SoundEffectsDisplayComponent],
  providers: [SoundEffectsPlayerService],
  templateUrl: './select-sound-effects-modal.component.html',
  styleUrl: './select-sound-effects-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectSoundEffectsModalComponent implements OnDestroy {
  readonly soundEffectStore = inject(SoundEffectStore);
  readonly soundEffectsPlayerService = inject(SoundEffectsPlayerService);
  readonly dialogRef =
    inject<MatDialogRef<SelectSoundEffectsSelection>>(MatDialogRef);
  readonly data = inject<SelectSoundEffectsSelection>(MAT_DIALOG_DATA);
  readonly uiPreferencesService = inject(UiPreferencesApiService);

  readonly paginationService!: SignalPaginationService<SoundEffect>;

  readonly soundEffects = computed(() => {
    return this.soundEffectStore
      .entities()
      .sort((a, b) => a.name.localeCompare(b.name));
  });
  readonly paginatedSoundEffects = computed(
    () => this.paginationService.currentPageData() ?? []
  );
  readonly paginationConfig = computed<PaginationConfig>(() => ({
    pageSizeOptions: DEFAULT_PAGINATION_PAGES,
    pageSize: this.paginationService.pageSize(),
    totalItems: this.paginationService.totalItems() ?? 0,
    currentPageIndex: this.paginationService.currentPageIndex() ?? 0,
  }));

  readonly loading = this.soundEffectStore.loading;
  readonly uiPreferences = toSignal(
    this.uiPreferencesService
      .getUiPreferences(UiPreferencesKey.SOUND_EFFECTS_SELECTION_MODAL)
      .pipe(take(1)),
    { initialValue: {} as UiPreferences }
  );
  readonly initialPageSize = computed(
    () => this.uiPreferences().pageSize ?? DEFAULT_PAGE_SIZE
  );

  readonly selection = signal<SoundEffect[]>([]);
  readonly selectAllState = signal<'checked' | 'unchecked' | 'indeterminate'>(
    'unchecked'
  );

  readonly currentlyPlaying = signal<SoundEffect | undefined>(undefined);
  readonly currentlyPlayingList = computed<string[]>(() => {
    const current = this.currentlyPlaying();
    return current ? [current.id] : [];
  });

  readonly currentSearch = signal<string>('');
  readonly currentQuery = computed<QueryRequest>(() => {
    const searchValue = this.currentSearch();
    return {
      search: searchValue.length > 0 ? searchValue : undefined,
    };
  });

  constructor() {
    this.soundEffectStore.loadAll(this.currentQuery);
    if (this.data.selectedSoundEffects) {
      this.selection.set(this.data.selectedSoundEffects);
    }

    this.paginationService = SignalPaginationService.create(this.soundEffects);
    this.paginationService.pageSize.set(this.initialPageSize());
    effect(() => {
      const pageSize = this.initialPageSize();
      if (this.paginationService.pageSize() === pageSize) {
        return;
      }
      this.paginationService.pageSize.set(pageSize);
    });
    effect(() => {
      if (this.loading()) {
        this.paginationService.resetPage();
      }
    });
  }

  async ngOnDestroy() {
    await this.stopAllPlayingEffects();
  }

  selectionChanged = (selectedEffects: SoundEffect[]) => {
    if (selectedEffects.length === this.soundEffects().length) {
      this.selectAllState.set('checked');
    } else if (this.selectAllState() === 'checked') {
      this.selectAllState.set('indeterminate');
    }
    if (selectedEffects.length === 0) {
      this.selectAllState.set('unchecked');
    }
    this.selection.set(selectedEffects);
  };

  async cancelClick() {
    await this.stopAllPlayingEffects();
    this.dialogRef.close(undefined);
  }

  async saveSelection() {
    await this.stopAllPlayingEffects();
    this.dialogRef.close({
      selectedSoundEffects: this.selection(),
    });
  }

  protected async playEffect(soundEffect: SoundEffect) {
    if (this.currentlyPlaying()) {
      await this.stopAllPlayingEffects();
    }
    this.currentlyPlaying.set(soundEffect);
    await this.soundEffectsPlayerService.playEffect({
      ...soundEffect,
      volume: Math.min(Math.max(soundEffect.volume ?? 0.7, 0.5), 0.9),
    });
    const previewPosition =
      soundEffect.duration <= 30 ? 1 : soundEffect.duration * 0.6;
    this.soundEffectsPlayerService.seekSoundEffect(
      soundEffect.id,
      previewPosition
    );
  }

  protected stopEffect(event: SoundEffect) {
    this.soundEffectsPlayerService.stopEffect(event.id);
    this.currentlyPlaying.set(undefined);
  }

  protected async stopAllPlayingEffects(): Promise<void> {
    const playingEffects = await firstValueFrom(
      this.soundEffectsPlayerService.playingEffects$
    );
    playingEffects.forEach((effect) => {
      this.soundEffectsPlayerService.stopEffect(effect.soundEffect.id);
    });
    this.currentlyPlaying.set(undefined);
  }

  protected updatePaginationPage(event: PageEvent) {
    this.paginationService.pageSize.set(event.pageSize);
    this.paginationService.goToPage(event.pageIndex);
    this.uiPreferencesService
      .patchUiPreferences(
        UiPreferencesKey.SOUND_EFFECTS_SELECTION_MODAL,
        {
          pageSize: event.pageSize,
        },
        false
      )
      .pipe(take(1))
      .subscribe();
  }
}
