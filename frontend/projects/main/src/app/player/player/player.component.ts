import {
  Component,
  computed,
  input,
  output,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  PlaybackState,
  PlaybackTrackPosition,
} from '../../models/playback.model';
import { iconSet } from '@general/icons/icons';
import { IconButtonComponent } from '@general/components/buttons/icon-button/icon-button.component';
import { PlayerBarComponent } from './player-bar/player-bar.component';
import { VolumeControlComponent } from './volume-control/volume-control.component';
import { RepeatStateButtonComponent } from './repeat-state-button/repeat-state-button.component';
import { ShuffleButtonComponent } from './shuffle-button/shuffle-button.component';
import { QueueIndicatorComponent } from './queue-indicator/queue-indicator.component';
import { ScrollOverflowTextDirective } from '@general/directives/scroll-overflow-text.directive';
import { SoundEffectBarSmartComponent } from './sound-effect-bar/sound-effect-bar-smart/sound-effect-bar-smart.component';
import {
  PlayerPlayButtonComponent,
  PlayerPlayButtonState,
} from './player-play-button/player-play-button.component';

@Component({
  selector: 'app-player',
  imports: [
    IconButtonComponent,
    PlayerBarComponent,
    VolumeControlComponent,
    RepeatStateButtonComponent,
    ShuffleButtonComponent,
    QueueIndicatorComponent,
    ScrollOverflowTextDirective,
    SoundEffectBarSmartComponent,
    PlayerPlayButtonComponent,
  ],
  templateUrl: './player.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './player.component.scss',
})
export class PlayerComponent {
  playBackState = input.required<PlaybackState>();
  trackPosition = input<PlaybackTrackPosition | undefined>(undefined);

  currentTrack = computed(() => this.playBackState().currentTrack);
  playing = computed(() => this.playBackState().isPlaying);
  playPauseState = computed(() => (this.playing() ? 'pause' : 'play'));
  queueCount = computed(() => this.playBackState().queue.length);
  volume = computed(() => this.playBackState().volume);
  repeat = computed(() => this.playBackState().repeat);
  shuffle = computed(() => this.playBackState().shuffle);

  skipPrev = output<void>();
  skipNext = output<void>();
  play = output<void>();
  pause = output<void>();
  stop = output<void>();
  fadeToStop = output<void>();
  seek = output<number>();
  volumeChange = output<number>();
  repeatChange = output<void>();
  shuffleChange = output<void>();
  navigateToActiveTrack = output<void>();

  readonly prevIcon = iconSet.PrevIcon;
  readonly nextIcon = iconSet.NextIcon;
  readonly playlistIcon = iconSet.PlaylistIcon;

  togglePlayPause(action: PlayerPlayButtonState) {
    if (action === 'pause') {
      this.pause.emit();
      return;
    }
    if (action === 'stop') {
      this.stop.emit();
      return;
    }
    if (action === 'fadeToStop') {
      this.fadeToStop.emit();
      return;
    }
    this.play.emit();
  }
}
