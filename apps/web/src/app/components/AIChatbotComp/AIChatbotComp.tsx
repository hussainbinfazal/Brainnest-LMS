'use client'

import { JSX } from "react"
type AiChatCompProps = {
    aiChat: any[],
    lessonTranscript: any[],
    // lessonTimestamp, lesson, course
    className?: string
}
export const AIChatBotComp = ({ aiChat, lessonTimestamp, lesson, course className }: AiChatCompProps): JSX.Element => {
    return <div>
        <p>Hi, I am an Ai Assitant for you to clear your doubts</p>
    </div>
}