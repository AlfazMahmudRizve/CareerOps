import BuildPage from '@/app/build/page';
import { EmbedHeightSync } from '@/components/embed/EmbedHeightSync';

export default function EmbedBuildPage() {
  return (
    <EmbedHeightSync className="min-h-[720px]">
      <BuildPage />
    </EmbedHeightSync>
  );
}
