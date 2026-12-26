import React from 'react';
import { Image as ImageIcon, Video as VideoIcon } from 'lucide-react';
import { GeminiWave } from './GeminiWave';
import { GeminiGradientText } from './GeminiGradientText';
import { GlassButton } from './GlassButton';
import { SAMPLE_IMAGES, type SampleAsset } from '../data/samples';

interface HomeScreenProps {
  onSelectPic: () => void;
  onSelectVideo: () => void;
  onSelectSample: (sample: SampleAsset) => void;
  isProcessing: boolean;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onSelectPic,
  onSelectVideo,
  onSelectSample,
  isProcessing,
}) => {
  return (
    <section
      aria-label="Convert background remover"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 pt-4 pb-28 md:px-8 md:pt-4 md:pb-28"
    >
      {/* Center Hero Section */}
      <div className="flex w-full max-w-2xl flex-col items-center text-center">
        <div className="w-full max-w-[500px]">
          <GeminiWave height={128} active={isProcessing} />
        </div>

        <GeminiGradientText
          as="h1"
          className="mt-1 text-balance text-[clamp(2.5rem,6.5vw,4.25rem)] leading-[1.06] font-extrabold tracking-[-0.035em]"
        >
          Bg Remover
        </GeminiGradientText>

        <p className="mt-2.5 max-w-md text-[15px] leading-relaxed text-slate-600">
          Remove photo backgrounds directly on your device with crisp transparent PNG export.
        </p>
      </div>

      {/* Primary Action Buttons (Lower-Middle, Stacked Frosted-Glass Pills) */}
      <div className="mt-8 flex w-full max-w-[390px] flex-col gap-3">
        <GlassButton
          label="Select Pic"
          ariaLabel="Select Pic to remove background"
          testId="select-pic-button"
          onClick={onSelectPic}
          trailingIcon={<ImageIcon className="h-[18px] w-[18px]" strokeWidth={2} />}
        />

        <GlassButton
          label="Select Video"
          ariaLabel="Select Video for frame-by-frame processing"
          testId="select-video-button"
          onClick={onSelectVideo}
          trailingIcon={<VideoIcon className="h-[18px] w-[18px]" strokeWidth={2} />}
        />
      </div>

      {/* Quick Studio Samples for instant one-tap testing */}
      <div className="mt-9 flex w-full max-w-[490px] flex-col items-center">
        <p className="text-[13px] font-medium text-slate-500">
          Or try a studio sample
        </p>

        <div className="mt-3.5 grid w-full grid-cols-3 gap-3 sm:gap-4">
          {SAMPLE_IMAGES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelectSample(sample)}
              aria-label={`Try sample ${sample.name}`}
              className="group flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-slate-900/[0.07] bg-white/75 p-2 shadow-xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-md active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <div className="aspect-square w-full overflow-hidden rounded-xl bg-slate-100">
                <img
                  src={sample.url}
                  alt={sample.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <span className="w-full truncate px-1 text-center text-[12px] font-medium text-slate-700">
                {sample.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
