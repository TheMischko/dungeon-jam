import { TestBed } from '@angular/core/testing';
import { QueueManager } from './queue.manager';
import { Track } from '@shared/models/track.model';
import { describe, beforeEach, it, expect } from 'vitest';
import { firstValueFrom } from 'rxjs';

describe('QueueManager', () => {
  let manager: QueueManager;

  const tracks: Track[] = Array.from({ length: 10 }, (_, i) => ({
    id: `track-${i + 1}`,
    name: `Track ${i + 1}`,
    duration: 100 + i * 10,
    url: `http://audio/track${i + 1}.mp3`,
  })) as unknown as Track[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [QueueManager],
    });
    manager = TestBed.inject(QueueManager);
  });

  it('should be created', () => {
    expect(manager).toBeTruthy();
  });

  it('should play tracks in order when shuffle is OFF', () => {
    manager.setShuffle(false);
    const firstTrack = manager.setQueue(tracks);

    expect(firstTrack?.id).toBe('track-1');
    expect(manager.peekNext()?.id).toBe('track-2');
  });

  it('should pick a shuffled first track when shuffle is ON and playing a playlist', () => {
    manager.setShuffle(true);

    const firstTrackIds = new Set<string>();
    // Call setQueue multiple times with shuffle ON
    for (let i = 0; i < 20; i++) {
      const firstTrack = manager.setQueue(tracks);
      if (firstTrack) {
        firstTrackIds.add(firstTrack.id);
      }
    }

    // With 10 tracks shuffled 20 times, there should be multiple distinct starting tracks
    expect(firstTrackIds.size).toBeGreaterThan(1);
  });

  it('should honor targetTrackId when clicked directly even if shuffle is ON', async () => {
    manager.setShuffle(true);
    const target = tracks[4]; // track-5
    const otherTracks = tracks.filter((t) => t.id !== target.id);

    const firstTrack = manager.setQueue([target, ...otherTracks], target.id);

    expect(firstTrack?.id).toBe('track-5');

    const upcoming = await firstValueFrom(manager.queue$);
    // Upcoming queue should contain the other 9 tracks
    expect(upcoming.length).toBe(9);
    expect(upcoming.map((item) => item.track.id)).not.toContain('track-5');
  });

  it('should keep currently playing track when shuffle is toggled on while playing', async () => {
    manager.setShuffle(false);
    manager.setQueue(tracks);

    // Advance to track-3
    manager.advanceNext(); // to track-2
    manager.advanceNext(); // to track-3

    // Toggle shuffle ON
    manager.setShuffle(true);

    // Upcoming queue should still have remaining tracks
    const upcoming = await firstValueFrom(manager.queue$);
    expect(upcoming.length).toBe(9);
    expect(upcoming.map((item) => item.track.id)).not.toContain('track-3');
  });

  it('clears injected playNext tracks when replaceUpcomingQueue is called', async () => {
    manager.setShuffle(false);
    manager.setQueue(tracks.slice(0, 3));
    manager.injectNextTrack(tracks[9]);

    manager.replaceUpcomingQueue([tracks[4], tracks[5]]);

    const upcoming = await firstValueFrom(manager.queue$);
    expect(upcoming.map((item) => item.track.id)).toEqual([
      'track-5',
      'track-6',
    ]);
    expect(upcoming.some((item) => item.isInjected)).toBe(false);
  });

  it('shifts currentIndex when removing an earlier track so upcoming queue stays intact', async () => {
    manager.setShuffle(false);
    manager.setQueue(tracks.slice(0, 4)); // track-1..track-4, currentIndex=0
    manager.advanceNext(); // currentIndex=1 (track-2)
    manager.advanceNext(); // currentIndex=2 (track-3)

    manager.removeTrack('track-1');

    const upcoming = await firstValueFrom(manager.queue$);
    expect(upcoming.map((item) => item.track.id)).toEqual(['track-4']);
    expect(manager.peekNext()?.id).toBe('track-4');
  });

  it('removes injected playNext tracks and resets currentIndex when removing active track', async () => {
    manager.setShuffle(false);
    manager.setQueue(tracks.slice(0, 3)); // track-1..track-3, currentIndex=0
    manager.injectNextTrack(tracks[9]); // track-10

    manager.removeTrack('track-10');
    manager.removeTrack('track-1');

    const upcoming = await firstValueFrom(manager.queue$);
    expect(upcoming.map((item) => item.track.id)).toEqual([
      'track-2',
      'track-3',
    ]);
    expect(manager.peekNext()?.id).toBe('track-2');
  });

  it('starts from first playlist track after injected intros are consumed', () => {
    manager.setShuffle(false);

    const introTrack = tracks[8];
    const playlistTracks = [tracks[0], tracks[1], tracks[2]];

    manager.setQueue([]);
    manager.injectNextTrack(introTrack);
    manager.setQueue(playlistTracks, undefined, true);

    const firstPlayed = manager.advanceNext();
    const secondPlayed = manager.advanceNext();

    expect(firstPlayed?.id).toBe(introTrack.id);
    expect(secondPlayed?.id).toBe(playlistTracks[0].id);
  });

  it('does not include injected intro tracks in history', () => {
    manager.setShuffle(false);

    const introTrack = tracks[8];
    const playlistTracks = [tracks[0], tracks[1]];

    manager.setQueue([]);
    manager.injectNextTrack(introTrack);
    manager.setQueue(playlistTracks, undefined, true);

    manager.advanceNext(); // intro
    const firstPlaylistTrack = manager.advanceNext();
    expect(firstPlaylistTrack?.id).toBe(playlistTracks[0].id);

    manager.advanceNext(firstPlaylistTrack); // move to second playlist track

    const prevTrack = manager.advancePrev();
    const noMoreHistory = manager.advancePrev();

    expect(prevTrack?.id).toBe(playlistTracks[0].id);
    expect(noMoreHistory).toBeUndefined();
  });
});
