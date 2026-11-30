import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { PlaylistStore } from '@general/stores/playlist.store';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Playlist } from '@shared/models/playlist.model';
import {
  MatFormField,
  MatLabel,
  MatOption,
  MatSelect,
  MatSelectChange,
} from '@angular/material/select';

@Component({
  selector: 'lib-playlist-select',
  imports: [MatSelect, MatOption, MatFormField, MatLabel],
  templateUrl: './playlist-select.component.html',
  styleUrl: './playlist-select.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PlaylistSelectComponent),
      multi: true,
    },
  ],
})
export class PlaylistSelectComponent implements OnInit, ControlValueAccessor {
  private readonly playlistStore = inject(PlaylistStore);

  readonly omitPlaylist = input<Playlist | undefined>(undefined);

  readonly value = signal<Playlist | null>(null);
  readonly disabled = signal(false);
  readonly label = input('Select Playlist');

  readonly playlists = this.playlistStore.entities;
  readonly loading = this.playlistStore.loading;

  readonly playlistOptions = computed<Playlist[]>(() => {
    const playlists = this.playlists();
    const omitPlaylist = this.omitPlaylist();
    if (!omitPlaylist) {
      return playlists;
    }
    const playlistMap = new Map(playlists.map((p) => [p.id, p]));
    const visited = new Set<string>();
    const stack = [omitPlaylist.id];

    while (stack.length > 0) {
      const currentId = stack.pop()!;
      if (visited.has(currentId)) {
        continue;
      }
      visited.add(currentId);
      const current =
        playlistMap.get(currentId) ??
        (currentId === omitPlaylist.id ? omitPlaylist : undefined);
      for (const childId of current?.childrenIds ?? []) {
        if (!visited.has(childId)) {
          stack.push(childId);
        }
      }
      for (const candidate of playlists) {
        if (candidate.ownershipId === currentId && !visited.has(candidate.id)) {
          stack.push(candidate.id);
        }
      }
    }

    return playlists.filter((p) => !visited.has(p.id));
  });

  ngOnInit() {
    if (!this.playlists().length) {
      this.playlistStore.load({});
    }
  }

  protected setValueFromSelect(event: MatSelectChange<Playlist>) {
    const newVal = event.value;
    this.value.set(newVal);
    this.valueChanged?.(newVal);
    this.touched?.();
  }

  private valueChanged: ((newVal: Playlist) => void) | undefined;
  private touched: (() => void) | undefined;

  writeValue(newVal: Playlist): void {
    this.value.set(newVal);
    this.valueChanged?.(newVal);
  }
  registerOnChange(fn: (newVal: Playlist) => void): void {
    this.valueChanged = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}
