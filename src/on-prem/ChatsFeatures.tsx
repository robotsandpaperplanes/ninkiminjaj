import ProductFeatures from './ProductFeatures';
import { applyFeature, demoFeatures, featureError, restoreChats } from './chats-model';

export default function ChatsFeatures() {
  return <ProductFeatures productName="Чаты" productGenitive="Чатов" catalogue={demoFeatures} storageKey="mts-link-on-prem-chats-features-v1" resultId="chats-feature-result" applyFeature={applyFeature} featureError={featureError} restore={restoreChats} showRecordStatus />;
}
