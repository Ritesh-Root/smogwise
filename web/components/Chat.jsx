import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ChatComposer, ChatMessage, ChatMessageBubble, ChatMessageList } from '@astryxdesign/core/Chat';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Markdown } from '@astryxdesign/core/Markdown';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { DISCLAIMER, SUGGESTED_QUESTIONS } from '../constants.js';
import { useChat } from '../hooks/useChat.js';

const SENDERS = {
  user: { sender: 'user', name: 'You' },
  model: { sender: 'assistant', name: 'SmogWise' },
};

/**
 * One turn as a chat message: the user's words as plain text, an answer as Markdown marked with the plan's language.
 * @param {{id: number, role: 'user' | 'model', text: string}} turn
 * @param {string} language
 */
const renderTurn = (turn, language) => (
  <ChatMessage key={turn.id} {...SENDERS[turn.role]}>
    <ChatMessageBubble>
      {turn.role === 'user' ? (
        <Text>{turn.text}</Text>
      ) : (
        <VStack lang={language}>
          <Markdown headingLevelStart={3}>{turn.text}</Markdown>
        </VStack>
      )}
    </ChatMessageBubble>
  </ChatMessage>
);

/**
 * Follow-up questions answered from the same live air data and household profile as the plan.
 * @param {{planRequest: import('../types.js').PlanRequest}} props
 */
export function Chat({ planRequest }) {
  const language = planRequest.profile.language;
  const chat = useChat(planRequest);

  return (
    <Card padding={6}>
      <VStack gap={4}>
        <Heading level={2}>Ask a follow-up</Heading>
        <HStack gap={2} wrap="wrap">
          {SUGGESTED_QUESTIONS.map((question) => (
            <Button key={question} label={question} variant="secondary" size="sm" onClick={() => chat.ask(question)} />
          ))}
        </HStack>
        <ChatMessageList isStreaming={chat.isAsking} aria-label="Conversation with SmogWise">
          {chat.turns.map((turn) => renderTurn(turn, language))}
          {chat.isAsking && (
            <ChatMessage {...SENDERS.model}>
              <ChatMessageBubble>
                <Spinner size="sm" label="Checking the air data..." />
              </ChatMessageBubble>
            </ChatMessage>
          )}
        </ChatMessageList>
        {chat.error && <Banner role="alert" status="error" title={chat.error} />}
        <ChatComposer
          value={chat.draft}
          onChange={chat.setDraft}
          onSubmit={chat.ask}
          isDisabled={chat.isAsking}
          placeholder="e.g. Is it safe for my son to play cricket at 5 pm?"
        />
        <Text type="supporting">{DISCLAIMER}</Text>
      </VStack>
    </Card>
  );
}
