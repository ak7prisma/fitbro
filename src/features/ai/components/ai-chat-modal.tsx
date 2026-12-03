import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';

import { AiHubContent } from './ai-hub-content';

type AiChatModalProps = {
  visible: boolean;
  onClose: () => void;
};

export function AiChatModal({ visible, onClose }: AiChatModalProps) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      height="88%"
      maxHeight="90%"
      keyboardAvoiding
      closeAccessibilityLabel="Tutup FitBro AI">
      <AiHubContent variant="modal" onClose={onClose} />
    </BottomSheetModal>
  );
}
