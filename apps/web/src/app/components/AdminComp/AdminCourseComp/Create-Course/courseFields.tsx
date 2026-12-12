// small reusable pieces that kill the repeated JSX

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ObjectId } from "bson";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
// import RHF context hook and controller
import { Controller, useFieldArray, useFormContext } from "react-hook-form";
// import ui pieces
import { RxCross2 } from "react-icons/rx";
// import shared field pieces

// import hooks and types
import { useFileUploadField } from "@/hooks/Video/useFileUploadField";
import { CreateCourseBody as CCreateCourse } from "@/utils/fieldsValidation/Client/courseSchemaValidation";
import { ProgressScroller } from "@/app/components/Scroller";
import { Button } from "@/components/ui/button";
import { LessonAiSuggestion } from "@/app/components/AILessonSuggestion/LessonAiSuggestion";
import Tiptap from "@/components/Tiptap/Tiptap";
const EMPTY_LESSON = {
  _id: new ObjectId().toHexString(),
  name: "",
  description: "",
  videoUrl: "",
  mp3Url: "",
  previewUrl: "",
  previewPublicId: "",
  durationInSeconds: 0,
  videoPublicId: "",
  sectionId: "",
  previewDurationInSeconds: 0,
  order: 0,
  isPreview: false,
};

export function getNextCourseLessonOrder(
  sections: { lessons?: { order?: number }[] }[] | undefined
): number {
  const lessonOrders = (sections ?? [])
    .flatMap((section) => section.lessons ?? [])
    .map((lesson) => lesson.order)
    .filter(
      (order): order is number =>
        typeof order === "number" && Number.isFinite(order)
    );

  return lessonOrders.length ? Math.max(...lessonOrders) + 1 : 0;
}
export function getNextCourseSectionOrder(
  sections: { order?: number }[] | undefined
): number {
  let sectionOrder: number[] = (sections ?? [])
    .map((section) => section.order)
    .filter(
      (order): order is number =>
        typeof order === "number" && Number.isFinite(order)
    );

  return sectionOrder.length ? Math.max(...sectionOrder) + 1 : 0;
}

////Course --------------------------------------------
///Label + input slot + error.message used by every field
export function Field({
  id,
  label,
  error,
  htmlFor,
  required,
  children,
}: {
  id?:string;
  label?: string;
  error?: string;
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    // vertical spacing wrapper
    <div className="space-y-2">
      {/* Field label with the optional star */}
      {label && (
        <Label htmlFor={htmlFor}>
          {/* The label text */}
          {label}
          {/* Star only when required; aria-hidden stops screen readers saying "star" */}
          {required && (
            <span aria-hidden="true" className="text-destructive">
              *
            </span>
          )}
        </Label>
      )}
      {/* the actual input */}
      {children}
      {/* error text only when present */}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
const getFileKind = (file: File): "image" | "video" | "other" => {
  // Any MIME type starting with "video/" is a video
  if (file.type.startsWith("video/")) return "video";
  // Any MIME type starting with "image/" is an image
  if (file.type.startsWith("image/")) return "image";
  // Anything else (pdf, zip, etc.)
  return "other";
};
///File input with skeleton while uploading
export function FileField(props: {
  label: string;
  accept: string;
  isUploading: boolean;
  fileName: string;
  fileKind: "image" | "video" | "other";
  url: string;
  // mp3Url: string,
  onFile: (file: File) => void;
  error?: string;
  onCancel?: () => void;
  onClear?: () => void;
  progress: number;
  disabled?: boolean;
  required?: boolean;
  children?: ReactNode;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    //reuse field for label + error
    <Field label={props.label} error={props.error} required={props.required}>
      {props.isUploading ? (
        <div className="relative">
          <Button
            type="button"
            className="absolute right-0 bottom-6 text-sm z-10 py-5 "
            onClick={props.onCancel}
          >
            Cancel Upload <RxCross2 />
          </Button>
          <Skeleton className="h-10 w-full skeleton-shimmer z-0" />
          <ProgressScroller progress={props.progress} className={"mt-2"} />
        </div>
      ) : (
        <>
          {/* Keep the native picker hidden; the button below opens it. */}
          <Input
            ref={fileInputRef}
            type="file"
            accept={props.accept}
            className="hidden"
            onChange={(e) => {
              const file: File | undefined = e.target.files?.[0];
              e.currentTarget.value = "";
              if (file) props.onFile(file);
            }}
            disabled={props.disabled}
          />
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={props.disabled}
            onClick={() => fileInputRef.current?.click()}
          >
            {props.fileName || props.url
              ? "Choose another file"
              : "Choose file"}
          </Button>
          {/* show chosen file name */}
          {props.fileName && (
            <p className="mt-1 text-sm text-gray-500">{props.fileName}</p>
          )}
          {/* Show a preview only when a URL exists */}
          {props.url &&
            // Video gets a player, image gets an <img>, anything else gets a plain link
            (props.fileKind === "video" ? (
              <video
                // Where the video file lives
                src={props.url}
                // Show play, pause, and seek controls
                controls
                // Load only metadata (duration, first frame), not the whole file
                preload="metadata"
                // Responsive width, limited height, black bars around odd aspect ratios
                className="mt-2 max-h-64 w-full rounded-md bg-black"
              />
            ) : props.fileKind === "image" ? (
              <img
                // Where the image file lives
                src={props.url}
                // Describe the image for screen readers
                alt={props.fileName ?? "Uploaded file"}
                // Responsive width, limited height, keep the full image visible
                className="mt-2 max-h-64 w-full rounded-md object-contain"
              />
            ) : (
              <a
                // Where the file lives
                href={props.url}
                // Open in a new tab
                target="_blank"
                // Security: stop the new tab from accessing this page
                rel="noopener noreferrer"
                // Link styling
                className="mt-2 inline-block text-sm text-blue-600 underline"
              >
                {/* Link text */}
                Open file
              </a>
            ))}
        </>
      )}
    </Field>
  );
}
// Stable empty array, so the default does not change identity on every render
const EMPTY: string[] = [];
// Turn "a, b,, c" into ["a", "b", "c"]
const parse = (raw: string): string[] =>
  raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export function CommaListField(props: {
  inputType: string;
  value: string[];
  onChange: (v: string[]) => void;
  onBlur?: () => void;
  placeholder?: string;
  required?: boolean;
}) {
  // Fall back to the stable empty array
  const value: string[] = props.value ?? EMPTY;
  //raw text lives here, not in the form
  const [text, setText] = useState(value.join(", "));
  /// Resync only when the form value really differs from what the user sees
  useEffect(() => {
    // Parse the text as currently typed
    const current = parse(text);
    // A reset or async load changes the value; normal typing does not, so commas survive
    //does what's in the input already mean the same thing as the form's array
    //user>raw>parsed>form
    if (JSON.stringify(current) !== JSON.stringify(value))
      setText(value.join(", "));
    // text is intentionally omitted, this must run when the form value changes, not on each keystroke
  }, [props.value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Input
      type={props.inputType}
      value={text}
      placeholder={props.placeholder}
      onChange={(e) => {
        setText(e.target.value);
        // Push the parsed array into the form immediately
        props.onChange(parse(e.target.value));
      }}
      // parse and commit when the user leaves the field
      onBlur={() => {
        // props.onChange(parse(text).join(', '));
        // normalise what the user sees
        setText(parse(text).join(", "));
        props.onBlur?.();
      }}
    />
  );
}

// true/false select that maps to a real boolean
export function BooleanSelect(props: {
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    //convert between string and boolean at the boundary
    <Select
      value={String(props.value)}
      onValueChange={(v) => props.onChange(v === "true")}
    >
      {/* trigger */}
      <SelectTrigger className="w-full">
        <SelectValue />
      </SelectTrigger>
      {/* options */}
      <SelectContent>
        <SelectItem value="true">True</SelectItem>
        <SelectItem value="false">False</SelectItem>
      </SelectContent>
    </Select>
  );
}

export function LessonItem({
  sectionIndex,
  lessonIndex,
  canRemove,
  onRemove,
  required,
}: {
  sectionIndex: number;
  lessonIndex: number;
  canRemove: boolean;
  onRemove: () => void;
  required?: boolean;
}) {
  // read form helpers from the provider, no prop drilling
  const {
    register,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext<CCreateCourse>();
  // separate upload state for the main video
  const video = useFileUploadField();
  // separate upload state for the preview video
  const preview = useFileUploadField();
  // shortcut to this lesson's errors
  const err = errors.sections?.[sectionIndex]?.lessons?.[lessonIndex];
  const totalLessonCount = (watch("sections") ?? []).reduce(
    (total, section) => total + (section.lessons?.length ?? 0),
    0
  );
  const maxLessonOrder = Math.max(totalLessonCount - 1, 0);
  ///main video: upload, the store the url and duration
  const handleVideo = async (file: File) => {
    //uplaod and get url
    const result = await video.upload(file, "lecture-video");
    if (!result) return;
    setValue(
      `sections.${sectionIndex}.lessons.${lessonIndex}.videoUrl`,
      result.url,
      { shouldValidate: true }
    );
    // setValue(`sections.${sectionIndex}.lessons.${lessonIndex}.mp3Url`, result.mp3Url, { shouldValidate: true });
    setValue(
      `sections.${sectionIndex}.lessons.${lessonIndex}.videoPublicId`,
      result.public_id,
      { shouldValidate: true }
    );
    setValue(
      `sections.${sectionIndex}.lessons.${lessonIndex}.durationInSeconds`,
      Math.floor(Number(result.duration ?? 0)),
      { shouldValidate: true }
    );
  };
  ///preview video: upload, the store the url and duration
  const handlePreview = async (file: File) => {
    //uplaod and get url
    const result = await preview.upload(file, "lecture_preview-video");
    if (!result) return;
    ///Field in schema, value and validation
    setValue(
      `sections.${sectionIndex}.lessons.${lessonIndex}.previewUrl`,
      result.url,
      { shouldValidate: true }
    );
    // setValue(`sections.${sectionIndex}.lessons.${lessonIndex}.mp3Url`, result.mp3Url, { shouldValidate: true });
    setValue(
      `sections.${sectionIndex}.lessons.${lessonIndex}.previewPublicId`,
      result.public_id,
      { shouldValidate: true }
    );
    setValue(
      `sections.${sectionIndex}.lessons.${lessonIndex}.previewDurationInSeconds`,
      Math.floor(Number(result.duration ?? 0)),
      { shouldValidate: true }
    );
  };
  return (
    <div className="relative mb-4 space-y-2 rounded-md border border-border p-2">
      {/* remove button, hidden for the first lesson */}
      {canRemove && (
        <button
          type="button"
          className="absolute right-2 top-0 text-lg rounded-full bg-red"
          onClick={onRemove}
        >
          <RxCross2 />
        </button>
      )}
      {/* lesson name */}
      <Field label="Lesson Name" error={err?.name?.message} required={true}>
        <Input
          {...register(`sections.${sectionIndex}.lessons.${lessonIndex}.name`)}
          placeholder="e.g. JavaScript Basics"
        />
      </Field>
      {/* lesson description */}
      <Field
        label="Lesson Description"
        error={err?.description?.message}
        required={true}
      >
        <Controller
          name={`sections.${sectionIndex}.lessons.${lessonIndex}.description`}
          control={control}
          render={({ field }) => (
            <Tiptap
              description={field.value ?? ""}
              onChange={field.onChange}
              placeholder="e.g. Variables, loops, functions"
            />
          )}
        />
        {/* <Input
          {...register(`sections.${sectionIndex}.lessons.${lessonIndex}.description`)}
          placeholder="e.g. Variables, loops, functions"
        /> */}
      </Field>

      <LessonAiSuggestion
        sectionIndex={sectionIndex}
        lessonIndex={lessonIndex}
      />

      {/* main video upload */}
      <FileField
        label="Lesson Video"
        accept="video/*"
        {...video}
        onFile={handleVideo}
        url={
          watch(`sections.${sectionIndex}.lessons.${lessonIndex}.videoUrl`) ??
          ""
        }
        fileKind={"video"}
        error={err?.videoUrl?.message ?? err?.videoPublicId?.message}
        onCancel={video.cancel}
        progress={video.progress}
        isUploading={video.isUploading}
        required={true}
      />
      {/* readOnly, NOT disabled: disabled inputs submit undefined in RHF */}
      <Field
        label="Lesson Duration (seconds)"
        error={err?.durationInSeconds?.message}
        required={true}
      >
        <Input
          type="number"
          min={0}
          readOnly
          {...register(
            `sections.${sectionIndex}.lessons.${lessonIndex}.durationInSeconds`,
            {
              valueAsNumber: true,
            }
          )}
        />
      </Field>
      {/* lesson order */}
      <Field label="Lesson Order" error={err?.order?.message} required={true}>
        <Input
          readOnly={watch("dripType") === "free"}
          min={0}
          max={maxLessonOrder}
          type="number"
          {...register(
            `sections.${sectionIndex}.lessons.${lessonIndex}.order`,
            { valueAsNumber: true }
          )}
        />
      </Field>
      {/* is this lesson a free preview */}
      <Field
        label="Lesson IsPreview"
        error={err?.isPreview?.message}
        required={true}
      >
        <Controller
          control={control}
          name={`sections.${sectionIndex}.lessons.${lessonIndex}.isPreview`}
          render={({ field }) => (
            <BooleanSelect
              value={field.value ?? false}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
      {/* preview video upload */}
      <FileField
        label="Lesson Preview Video"
        accept="video/*"
        {...preview}
        onFile={handlePreview}
        url={
          watch(`sections.${sectionIndex}.lessons.${lessonIndex}.previewUrl`) ??
          ""
        }
        fileKind="video"
        error={err?.previewUrl?.message ?? err?.previewPublicId?.message}
        onCancel={preview.cancel}
        progress={preview.progress}
        isUploading={preview.isUploading}
        disabled={
          !watch(`sections.${sectionIndex}.lessons.${lessonIndex}.isPreview`)
        }
      />
    </div>
  );
}

// Props for one section row
export const SectionItem: React.FC<{
  // Position of this section in the sections array
  sectionIndex: number;
  // Whether the remove button is shown
  canRemove: boolean;
  // Parent owns the sections array, so it handles removal
  onRemove: () => void;
  onCancel?: () => void;
}> = ({ sectionIndex, canRemove, onRemove, onCancel }) => {
  // Get form helpers from the nearest <FormProvider>
  const {
    register,
    control,
    setValue,
    watch,
    getValues,
    formState: { errors },
  } = useFormContext<CCreateCourse>();
  // Safe here: top level of a component, called once per render
  const lessons = useFieldArray({
    control,
    name: `sections.${sectionIndex}.lessons`,
  });
  const sectionCount = watch("sections")?.length ?? 0;
  const addLesson = () => {
    const isFree = getValues("dripType") === "free";
    const order = isFree
      ? getNextCourseLessonOrder(getValues("sections"))
      : EMPTY_LESSON.order;
    lessons.append({ ...EMPTY_LESSON, order });
  };

  // Render this one section
  return (
    // Wrapper for the section
    <div className="relative mb-4 space-y-2 rounded-md border border-border p-2">
      {/* Remove button, only for sections after the first */}
      {canRemove && (
        <button
          type="button"
          className="absolute right-2 top-0 text-lg rounded-full bg-red"
          onClick={onRemove}
        >
          <RxCross2 />
        </button>
      )}
      {/* Section title */}
      <Field
        label="Title"
        error={errors.sections?.[sectionIndex]?.title?.message}
        required={true}
      >
        <Input {...register(`sections.${sectionIndex}.title`)} />
      </Field>
      {/* Section description */}
      <Field
        label="Description"
        error={errors.sections?.[sectionIndex]?.description?.message}
        required={true}
      >
        <Controller
          name={`sections.${sectionIndex}.description`}
          control={control}
          render={({ field }) => (
            <Tiptap
              description={field.value ?? ""}
              onChange={field.onChange}
              placeholder="Write a brief description of this section here..."
            />
          )}
        />
      </Field>
      <Field
        label="Section Order"
        error={errors.sections?.[sectionIndex]?.order?.message}
        required={true}
      >
        <Input
          readOnly={watch("dripType") === "free"}
          min={0}
          max={Math.max(sectionCount - 1, 0)}
          type="number"
          {...register(`sections.${sectionIndex}.order`, {
            valueAsNumber: true,
          })}
        />
      </Field>
      {/* One LessonItem per lesson, lesson.id is the stable key */}
      {lessons.fields.map((lesson, lessonIndex) => (
        <LessonItem
          key={lesson.id}
          sectionIndex={sectionIndex}
          lessonIndex={lessonIndex}
          canRemove={lessonIndex > 0}
          onRemove={() => lessons.remove(lessonIndex)}
        />
      ))}
      {/* Add a lesson, spread so each lesson is a fresh object */}
      <Button type="button" variant="outline" onClick={addLesson}>
        + Add Lesson
      </Button>
    </div>
  );
};
