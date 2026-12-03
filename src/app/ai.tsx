import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { AiHubContent } from '@/features/ai/components/ai-hub-content';

export default function AiHubScreen() {
  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AiHubContent
        variant="screen"
        onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
    </KeyboardAvoidingView>
  );
}
