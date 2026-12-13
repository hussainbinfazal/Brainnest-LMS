import { Model, Schema, model, models } from 'mongoose';

import { CourseTranscriptStatus } from './Enums';

type TranscriptSegment = {
    start: number;
    end: number;
    text: string;
};

type ILessonTranscript = {
    courseId: string;
    lessonId: string;
    lessonTranscript: string;
    lessonPreviewTranscript: string;
    lessonSegments: TranscriptSegment[];
    lessonPreviewSegments: TranscriptSegment[];
    status: string;
};
const LessonTranscriptSchema = new Schema<ILessonTranscript>(
    {
        courseId: {
            type: String,
            required: true,
        },
        lessonId: {
            type: String,
            required: true,
        },
        lessonTranscript: {
            type: String,
            required: true,
        },
        lessonPreviewTranscript: {
            type: String,
            required: true,
        },
        lessonSegments: [
            {
                start: { type: Number, required: true },
                end: { type: Number, required: true },
                text: { type: String, required: true },
            },
        ],
        lessonPreviewSegments: [
            {
                start: { type: Number, required: true },
                end: { type: Number, required: true },
                text: { type: String, required: true },
            },
        ],
        status: {
            type: String,
            enum: Object.values(CourseTranscriptStatus),
            default: CourseTranscriptStatus.Processing,
            required: true,
        },
    },
    { timestamps: true },
);

LessonTranscriptSchema.index(
    { courseId: 1, lessonId: 1 },
    { unique: true }  // One transcript per lesson per course
);

const LessonTranscript: Model<ILessonTranscript> =
    models.CourseTranscript ||
    model<ILessonTranscript>('LessonTranscript', LessonTranscriptSchema);
export default LessonTranscript;