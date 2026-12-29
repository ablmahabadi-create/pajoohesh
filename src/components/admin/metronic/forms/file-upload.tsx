'use client';

import * as React from 'react';
import { cn } from '@/lib/admin/utils';
import { Alert, AlertContent, AlertDescription, AlertTitle } from '@/components/admin/metronic/ui/alert';
import { Button } from '@/components/admin/metronic/ui/button';
import { formatBytes, useFileUpload, type FileMetadata, type FileWithPreview } from '@/hooks/admin/use-file-upload';
import {
  FileArchiveIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  HeadphonesIcon,
  ImageIcon,
  TriangleAlert,
  UploadIcon,
  VideoIcon,
  XIcon,
} from 'lucide-react';

export type FileUploadLabels = {
  title?: string;
  description?: string;
  hint?: string;
  selectButton?: string;
  openFilePicker?: string;
  clearAll?: string;
  removeFile?: string;
  errorsTitle?: string;
  filesCount?: (count: number) => string;
  maxFilesExceeded?: (maxFiles: number) => string;
  filesTooLarge?: (maxSize: string) => string;
  fileTooLarge?: (fileName: string, maxSize: string) => string;
  fileTypeNotAccepted?: (fileName: string) => string;
};

const DEFAULT_LABELS: Required<FileUploadLabels> = {
  title: 'Upload files',
  description: 'Drag and drop files here or click to browse',
  hint: 'Support for multiple file types up to {maxSize} each',
  selectButton: 'Select files',
  openFilePicker: 'Open file picker',
  clearAll: 'Clear all',
  removeFile: 'Remove file',
  errorsTitle: 'File upload error(s)',
  filesCount: (count) => `${count} file(s) selected`,
  maxFilesExceeded: (maxFiles) => `You can only upload a maximum of ${maxFiles} files.`,
  filesTooLarge: (maxSize) => `Some files exceed the maximum size of ${maxSize}.`,
  fileTooLarge: (fileName, maxSize) => `File "${fileName}" exceeds the maximum size of ${maxSize}.`,
  fileTypeNotAccepted: (fileName) => `File "${fileName}" is not an accepted file type.`,
};

export interface FileUploadProps {
  id?: string;
  className?: string;
  maxFiles?: number;
  maxSize?: number;
  accept?: string;
  multiple?: boolean;
  initialFiles?: FileMetadata[];
  labels?: FileUploadLabels;
  onFilesChange?: (files: FileWithPreview[]) => void;
  onFilesAdded?: (files: FileWithPreview[]) => void;
}

function getFileIcon(file: File | FileMetadata) {
  const type = file.type || '';
  if (type.startsWith('image/')) return <ImageIcon className="size-4" />;
  if (type.startsWith('video/')) return <VideoIcon className="size-4" />;
  if (type.startsWith('audio/')) return <HeadphonesIcon className="size-4" />;
  if (type.includes('excel') || type.includes('sheet')) return <FileSpreadsheetIcon className="size-4" />;
  if (type.includes('zip') || type.includes('rar') || type.includes('archive')) return <FileArchiveIcon className="size-4" />;
  return <FileTextIcon className="size-4" />;
}

/**
 * Independent file picker/dropzone component for the Gitira admin.
 * It handles local selection, validation and listing only; it never sends the
 * files anywhere. Callers own the actual upload through `onFilesChange`.
 */
export function FileUpload({
  id,
  className,
  maxFiles = 5,
  maxSize = 10 * 1024 * 1024,
  accept = '*',
  multiple = true,
  initialFiles,
  labels,
  onFilesChange,
  onFilesAdded,
}: FileUploadProps) {
  const l = { ...DEFAULT_LABELS, ...labels };

  const [{ files, isDragging, errors }, { removeFile, clearFiles, handleDragEnter, handleDragLeave, handleDragOver, handleDrop, openFileDialog, getInputProps }] =
    useFileUpload({
      maxFiles,
      maxSize,
      accept,
      multiple,
      initialFiles,
      messages: {
        fileTooLarge: l.fileTooLarge,
        fileTypeNotAccepted: l.fileTypeNotAccepted,
        maxFilesExceeded: l.maxFilesExceeded,
        filesTooLarge: l.filesTooLarge,
      },
      onFilesChange,
      onFilesAdded,
    });

  const generatedId = React.useId();
  const inputId = id || generatedId;

  return (
    <div data-slot="file-upload" className={cn('flex flex-col gap-4', className)}>
      <div
        data-slot="file-upload-dropzone"
        data-dragging={isDragging || undefined}
        className={cn(
          'relative rounded-lg border border-dashed p-6 text-center transition-colors',
          isDragging
            ? 'border-primary bg-primary/5'
            : 'border-muted-foreground/25 hover:border-muted-foreground/50',
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input {...getInputProps({ id: inputId, className: 'sr-only' })} aria-label={l.selectButton} />

        <div className="flex flex-col items-center gap-3">
          <div
            className={cn(
              'flex h-12 w-12 items-center justify-center rounded-full',
              isDragging ? 'bg-primary/10' : 'bg-muted',
            )}
          >
            <UploadIcon className={cn('h-5 w-5', isDragging ? 'text-primary' : 'text-muted-foreground')} />
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-semibold">{l.title}</h3>
            <p className="text-sm text-muted-foreground">{l.description}</p>
            {maxSize !== Infinity && (
              <p className="text-xs text-muted-foreground">{l.hint.replace('{maxSize}', formatBytes(maxSize))}</p>
            )}
          </div>

          <Button type="button" onClick={openFileDialog} aria-label={l.openFilePicker}>
            <UploadIcon />
            {l.selectButton}
          </Button>
        </div>
      </div>

      {files.length > 0 && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium" aria-live="polite">
            {l.filesCount(files.length)}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={clearFiles}>
            {l.clearAll}
          </Button>
        </div>
      )}

      {files.length > 0 && (
        <ul data-slot="file-upload-list" className="space-y-2">
          {files.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
            >
              {item.preview && item.file.type.startsWith('image/') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.preview}
                  alt={item.file.name}
                  className="h-10 w-10 shrink-0 rounded-md border object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground">
                  {getFileIcon(item.file)}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.file.name}</p>
                <p className="text-xs text-muted-foreground">{formatBytes(item.file.size)}</p>
              </div>

              <Button
                type="button"
                variant="ghost"
                mode="icon"
                size="sm"
                className="size-7 shrink-0 text-muted-foreground"
                onClick={() => removeFile(item.id)}
                aria-label={`${l.removeFile}: ${item.file.name}`}
                title={l.removeFile}
              >
                <XIcon className="size-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {errors.length > 0 && (
        <div aria-live="assertive">
          <Alert variant="destructive" appearance="light">
            <AlertContent>
              <AlertTitle className="flex items-center gap-2">
                <TriangleAlert className="size-4" aria-hidden="true" />
                {l.errorsTitle}
              </AlertTitle>
              <AlertDescription>
                {errors.map((error, index) => (
                  <p key={index} className="last:mb-0">
                    {error}
                  </p>
                ))}
              </AlertDescription>
            </AlertContent>
          </Alert>
        </div>
      )}
    </div>
  );
}
