import { z } from './zod'

const EMAIL_MESSAGE = 'Введіть коректний email, наприклад name@example.com'
const NAME_MESSAGE = "Ім'я має містити від 2 до 60 символів"

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, NAME_MESSAGE).max(60, NAME_MESSAGE),
    email: z.string().trim().pipe(z.email(EMAIL_MESSAGE)),
    password: z.string().min(8, 'Пароль має містити щонайменше 8 символів'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Паролі не збігаються',
  })

export type RegisterValues = z.infer<typeof registerSchema>

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Вкажіть email'),
  password: z.string().min(1, 'Вкажіть пароль'),
})

export type LoginValues = z.infer<typeof loginSchema>
