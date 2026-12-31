import type { GuidedVideo } from '../content';

// One video, started by the tap that opened it. YouTube's privacy-enhanced (no-cookie) player loads only then.
// "autoplay" must be allowed to the frame, or the browser waits for a second tap. Some phones (iPhone) still do.
export default function VideoPlayer({ video }: { video: GuidedVideo }) {
  return (
    <>
      <div className="rounded-2xl overflow-hidden aspect-video bg-black shrink-0">
        {video.file ? (
          <video className="w-full h-full" src={video.file} controls autoPlay playsInline aria-label={video.title} />
        ) : (
          <iframe
            className="w-full h-full"
            src={`https://www.youtube-nocookie.com/embed/${video.id}?rel=0&playsinline=1&autoplay=1`}
            title={video.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        )}
      </div>
    </>
  );
}
