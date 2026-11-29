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
import {
  ControlValueAccessor,
  FormControl,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
} from '@angular/forms';
import { Playlist } from '@shared/models/playlist.model';
import { MatFormField, MatLabel, MatOption } from '@angular/material/select';
import { MatInput } from '@angular/material/input';
import {
  MatAutocomplete,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from '@angular/material/autocomplete';
import { startWith } from 'rxjs';
import {
  PlaylistSelectOption,
  sortAndGroupPlaylists,
} from './playlist-select.utils';
import { NgStyle } from '@angular/common';

@Component({
  selector: 'lib-playlist-select',
  imports: [
    MatOption,
    MatFormField,
    MatLabel,
    MatInput,
    MatAutocompleteTrigger,
    MatAutocomplete,
    ReactiveFormsModule,
    NgStyle,
  ],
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

  readonly label = input('Select Playlist');
  readonly omitPlaylist = input<Playlist | undefined>(undefined);

  readonly textControl = new FormControl<string | Playlist>('');

  readonly value = signal<Playlist | null>(null);
  readonly disabled = signal(false);

  readonly playlists = this.playlistStore.entities;
  readonly loading = this.playlistStore.loading;

  readonly searchQuery = signal<string>('');
  readonly matchedIds = computed<Set<string> | null>(() => {
    const query = this.searchQuery().trim();
    return query ? this.getMatchingIds(query) : null;
  });

  readonly playlistOptions = computed<PlaylistSelectOption[]>(() => {
    const playlists = this.playlists();
    const omitPlaylist = this.omitPlaylist();
    const matchedIds = this.matchedIds();
    const fullOptions = sortAndGroupPlaylists(playlists);
    const matchedOptions = matchedIds
      ? fullOptions.filter((o) => matchedIds.has(o.playlist.id))
      : fullOptions;

    if (!omitPlaylist) {
      return matchedOptions;
    }

    const playlistMap = new Map(playlists.map((p) => [p.id, p]));
    const omittedIds = new Set<string>();
    const stack = [omitPlaylist.id];

    while (stack.length > 0) {
      const currentId = stack.pop()!;
      if (omittedIds.has(currentId)) {
        continue;
      }
      omittedIds.add(currentId);
      const current =
        playlistMap.get(currentId) ??
        (currentId === omitPlaylist.id ? omitPlaylist : undefined);
      for (const childId of current?.childrenIds ?? []) {
        if (!omittedIds.has(childId)) {
          stack.push(childId);
        }
      }
      for (const candidate of playlists) {
        if (
          candidate.ownershipId === currentId &&
          !omittedIds.has(candidate.id)
        ) {
          stack.push(candidate.id);
        }
      }
    }

    return matchedOptions.filter((o) => !omittedIds.has(o.playlist.id));
  });

  readonly playlistIdMap = computed(() => {
    return new Map<string, Playlist>(this.playlists().map((p) => [p.id, p]));
  });

  constructor() {
    this.textControl.valueChanges.pipe(startWith('')).subscribe((value) => {
      const name = typeof value === 'string' ? value : '';
      this.searchQuery.set(name);
    });
  }

  ngOnInit() {
    if (!this.playlists().length) {
      this.playlistStore.load({});
    }
  }

  protected setValueFromSelect(event: MatAutocompleteSelectedEvent) {
    const newVal = event.option.value as Playlist | null;
    this.commitValue(newVal);
    this.touched?.();
  }

  protected displayFn(playlist: Playlist | null): string {
    if (!playlist) {
      return '';
    }
    return playlist.name;
  }

  protected onBlur(): void {
    const currentValue = this.textControl.value;

    if (typeof currentValue === 'string') {
      if (currentValue.trim() === '') {
        this.commitValue(null);
      } else {
        const match = this.findExactMatch(currentValue);
        if (match) {
          this.commitValue(match);
        } else {
          this.textControl.setValue(this.value(), { emitEvent: false });
          this.searchQuery.set('');
        }
      }
    }

    this.touched?.();
  }

  private findExactMatch(name: string): Playlist | null {
    const filterValue = name.trim().toLowerCase();
    if (!filterValue) {
      return null;
    }
    const match = this.playlistOptions().find(
      (option) => option.playlist.name.toLowerCase() === filterValue
    );
    return match?.playlist ?? null;
  }

  private commitValue(newVal: Playlist | null): void {
    this.value.set(newVal);
    this.textControl.setValue(newVal, { emitEvent: false });
    this.searchQuery.set('');
    this.valueChanged?.(newVal);
  }

  private valueChanged: ((newVal: Playlist | null) => void) | undefined;
  private touched: (() => void) | undefined;

  writeValue(newVal: Playlist | null): void {
    this.value.set(newVal);
    this.textControl.setValue(newVal, { emitEvent: false });
  }
  registerOnChange(fn: (newVal: Playlist | null) => void): void {
    this.valueChanged = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
    if (isDisabled) {
      this.textControl.disable({ emitEvent: false });
    } else {
      this.textControl.enable({ emitEvent: false });
    }
  }

  private getMatchingIds(name: string): Set<string> {
    const filterValue = name.trim().toLowerCase();
    if (!filterValue) {
      return new Set(this.playlists().map((p) => p.id));
    }

    const idMap = this.playlistIdMap();
    const directMatches = this.playlists().filter((p) =>
      p.name.toLowerCase().includes(filterValue)
    );

    const result = new Set<string>();

    const addWithAncestors = (playlist: Playlist): void => {
      let current: Playlist | undefined = playlist;
      while (current && !result.has(current.id)) {
        result.add(current.id);
        current = current.ownershipId
          ? idMap.get(current.ownershipId)
          : undefined;
      }
    };

    const addWithDescendants = (playlist: Playlist): void => {
      if (result.has(playlist.id)) {
        return;
      }
      result.add(playlist.id);
      playlist.childrenIds?.forEach((childId) => {
        const child = idMap.get(childId);
        if (child) {
          addWithDescendants(child);
        }
      });
    };

    directMatches.forEach((playlist) => {
      addWithAncestors(playlist);
      addWithDescendants(playlist);
    });

    return result;
  }

  protected getPlaylistParent(playlist: Playlist): Playlist | null {
    if (!playlist.ownershipId) {
      return null;
    }
    return this.playlistIdMap().get(playlist.ownershipId) ?? null;
  }

  protected readonly Array = Array;

  protected getDepthIndent(depth: number) {
    if (depth === 0) {
      return {};
    }
    return { width: `${Math.min(depth, 5)}rem` };
  }
}
