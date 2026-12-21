import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SectionHeading } from '../components/SectionHeading';
import { VideoPlayer } from '../components/VideoPlayer';
import { FINAL_VIDEO } from '../content/collection';

interface FinalVideoSectionProps {
  onContinue: () => void;
  onBackToCollection: () => void;
}

/**
 * "One last thing" — the personal video message.
 * The custom VideoPlayer detects automatically whether the video file exists
 * and otherwise shows a polished poster placeholder with drop-in instructions.
 */
export function FinalVideoSection({ onContinue, onBackToCollection }: FinalVideoSectionProps) {
  return (
    <section
      id="video"
      aria-labelledby="video-title"
      className="relative mx-auto w-full max-w-7xl scroll-mt-24 px-5 pt-24 pb-24 sm:px-8 md:pt-28 lg:px-10"
    >
      <SectionHeading
        id="video-title"
        eyebrow={FINAL_VIDEO.eyebrow}
        title={FINAL_VIDEO.title}
        subtitle={FINAL_VIDEO.subtitle}
      />

      <div className="mx-auto mt-10 max-w-4xl sm:mt-12">
        <div className="paper-card relative p-2.5 sm:p-3.5">
          <span aria-hidden="true" className="tape-strip tape-strip--rose -top-3 left-8 hidden w-24 -rotate-[8deg] sm:block" />
          <span aria-hidden="true" className="tape-strip -top-3 right-8 hidden w-24 rotate-[7deg] sm:block" />
          <VideoPlayer
            src={FINAL_VIDEO.videoSrc}
            poster={FINAL_VIDEO.posterSrc}
            title={FINAL_VIDEO.title}
            posterAlt={FINAL_VIDEO.posterAlt}
            expectedPath={FINAL_VIDEO.expectedPath}
            missingHeadline={FINAL_VIDEO.placeholderHeadline}
            missingBody={FINAL_VIDEO.placeholderBody}
            placeholderBadge={FINAL_VIDEO.placeholderBadge}
            note={FINAL_VIDEO.note}
          />
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <button type="button" onClick={onBackToCollection} className="btn-ghost btn-sm">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to the collection
          </button>
          <button type="button" onClick={onContinue} className="btn-primary group">
            Continue
            <ArrowRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
            />
          </button>
        </div>
      </div>
    </section>
  );
}
