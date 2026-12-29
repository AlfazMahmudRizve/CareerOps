import { EmbedChecker } from '@/components/embed/EmbedChecker';
import { EmbedHeightSync } from '@/components/embed/EmbedHeightSync';

export default function EmbedOptimizePage() {
  return (
    <EmbedHeightSync className="px-3 py-4">
      <EmbedChecker />
    </EmbedHeightSync>
  );
}
