import ProductFeatures from './ProductFeatures';
import { applyFeature, demoFeatures, featureError } from './meetings-model';

export default function MeetingsFeatures() {
  return <ProductFeatures productName="Встречи" productGenitive="Встреч" catalogue={demoFeatures} storageKey="mts-link-on-prem-meetings-features-v1" resultId="meetings-feature-result" applyFeature={applyFeature} featureError={featureError} />;
}
