import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { Track } from '@shared/models/track.model';
import { HowlTrack } from '../utils/howl-track';
import { PlaybackService } from './playback.service';

import { AudioPlayerService } from './audio-player.service';

describe('AudioPlayerService', () => {
  let service: AudioPlayerService;
  let volumeSubject: BehaviorSubject<number>;
  let pauseSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    volumeSubject = new BehaviorSubject<number>(0.35);
    pauseSpy = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        {
          provide: PlaybackService,
          useValue: {
            volume$: volumeSubject.asObservable(),
            pause: pauseSpy,
          },
        },
      ],
    });
    service = TestBed.inject(AudioPlayerService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('syncs volume from PlaybackService, pauses main playback, and seeks to startPosition once', async () => {
    const playSpy = vi.spyOn(HowlTrack.prototype, 'play').mockResolvedValue();
    const seekSpy = vi.spyOn(HowlTrack.prototype, 'seek').mockReturnValue();
    const setVolumeSpy = vi.spyOn(HowlTrack.prototype, 'setVolume');

    const track: Track = {
      id: 't1',
      name: 'Track 1',
      url: 'C:/music/t1.mp3',
      duration: 100,
      tags: [],
    };

    await service.play(track, 72);

    expect(pauseSpy).toHaveBeenCalledTimes(1);
    expect(seekSpy).toHaveBeenCalledWith(72);
    expect(playSpy).toHaveBeenCalledTimes(1);

    volumeSubject.next(0.6);
    expect(setVolumeSpy).toHaveBeenCalledWith(0.6);
  });
});
