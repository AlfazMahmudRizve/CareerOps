import OptimizePage from '@/app/optimize/page';
import { EmbedHeightSync } from '@/components/embed/EmbedHeightSync';

export default function EmbedOptimizePage() {
  return (
    <EmbedHeightSync className="px-3 py-4">
      <OptimizePage />
    </EmbedHeightSync>
  );
}
