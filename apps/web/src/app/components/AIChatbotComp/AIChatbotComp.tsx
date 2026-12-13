'use client';

import { useState } from 'react';
import { Send, Bot, User, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

type Message = {
    id: string;
    role: 'assistant' | 'user';
    content: string;
};

type AiChatCompProps = {
    aiChat?: Message[];
    lessonTranscript?: any[];
    className?: string;
};

export const AIChatBotComp = ({
    aiChat = [
        { id: '1', role: 'assistant', content: 'Hi there! I am your AI assistant. How can I help you clear your doubts today?' },
        { id: '2', role: 'user', content: 'Can you explain the main concept of this lesson?' },
        { id: '3', role: 'assistant', content: 'Certainly! This lesson focuses on the core principles of MERN stack integration...' }
    ],
    className
}: AiChatCompProps) => {
    const [messages, setMessages] = useState<Message[]>(aiChat);
    const [input, setInput] = useState('');

    return (
        <div className={cn('flex flex-col h-[500px] w-full max-w-md bg-card border border-border rounded-xl shadow-lg overflow-hidden', className)}>
            {/* Header */}
            <div className="p-4 border-b border-border bg-accent/50 flex items-center gap-3">
                <div className="bg-primary text-primary-foreground p-2 rounded-lg">
                    <Sparkles size={20} />
                </div>
                <div>
                    <h3 className="font-semibold text-sm">AI Learning Assistant</h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <span className="w-2 h-2 bg-green-500 rounded-full"></span> Online
                    </p>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'assistant' ? 'bg-primary/10 text-primary' : 'bg-secondary text-secondary-foreground'
                            }`}>
                            {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
                        </div>
                        <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.role === 'assistant'
                            ? 'bg-muted text-muted-foreground rounded-tl-none'
                            : 'bg-primary text-primary-foreground rounded-tr-none'
                            }`}>
                            {msg.content}
                        </div>
                    </div>
                ))}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-border bg-card">
                <div className="relative flex items-center">
                    <input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask a question..."
                        className="w-full pl-4 pr-12 py-3 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                    />
                    <button className="absolute right-2 p-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity">
                        <Send size={16} />
                    </button>
                </div>
            </div>
        </div>
    );
};
