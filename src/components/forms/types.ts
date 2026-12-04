export type ActionResult<E extends string = never, D extends object = Record<never, never>> =
  ({ ok: true } & D) | { ok: false; error: E | 'unknown' }

export type FormPreview = 'errors' | 'server' | 'submitting' | 'success'

export type FormProps<V, E extends string = never, D extends object = Record<never, never>> = {
  onSubmit: (values: V) => Promise<ActionResult<E, D>>
  defaultValues?: Partial<V>
  preview?: FormPreview
}
