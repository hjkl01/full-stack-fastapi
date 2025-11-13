import {
  Button,
  ButtonGroup,
  DialogActionTrigger,
  Input,
  Text,
  Textarea,
  VStack,
} from "@chakra-ui/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { type SubmitHandler, useForm } from "react-hook-form"
import { FaCopy, FaPlus } from "react-icons/fa"

import { type ApiError, TokensService } from "@/client"
import useCustomToast from "@/hooks/useCustomToast"
import { handleError } from "@/utils"
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog"
import { Field } from "../ui/field"

interface TokenForm {
  name: string
  description?: string
}

const AddToken = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [createdToken, setCreatedToken] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const { showSuccessToast } = useCustomToast()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TokenForm>({
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      name: "",
      description: "",
    },
  })

  const mutation = useMutation({
    mutationFn: (data: TokenForm) =>
      TokensService.createToken({
        requestBody: { name: data.name, description: data.description },
      }),
    onSuccess: (data) => {
      showSuccessToast("Token created successfully.")
      setCreatedToken(data.token || null)
      reset()
      queryClient.invalidateQueries({ queryKey: ["tokens"] })
    },
    onError: (err: ApiError) => {
      handleError(err)
    },
  })

  const onSubmit: SubmitHandler<TokenForm> = async (data) => {
    mutation.mutate(data)
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    showSuccessToast("Token copied to clipboard!")
  }

  const handleClose = () => {
    setIsOpen(false)
    setCreatedToken(null)
    reset()
  }

  return (
    <DialogRoot
      size={{ base: "xs", md: "md" }}
      placement="center"
      open={isOpen}
      onOpenChange={({ open }) => setIsOpen(open)}
    >
      <DialogTrigger asChild>
        <Button variant="solid" mb={4}>
          <FaPlus fontSize="16px" />
          创建 Token
        </Button>
      </DialogTrigger>
      <DialogContent>
        {createdToken ? (
          <>
            <DialogHeader>
              <DialogTitle>Token 创建成功</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <VStack gap={4} align="stretch">
                <Text>
                  请保存此
                  Token，您将无法再次查看它。如果丢失，请删除并重新创建。
                </Text>
                <Field label="Token">
                  <Input
                    value={createdToken}
                    readOnly
                    fontFamily="monospace"
                    fontSize="sm"
                  />
                </Field>
                <Button onClick={() => copyToClipboard(createdToken)}>
                  <FaCopy style={{ marginRight: "8px" }} />
                  复制 Token
                </Button>
              </VStack>
            </DialogBody>
            <DialogFooter>
              <Button onClick={handleClose}>关闭</Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogHeader>
              <DialogTitle>创建 Token</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <VStack gap={4}>
                <Field
                  required
                  invalid={!!errors.name}
                  errorText={errors.name?.message}
                  label="名称"
                >
                  <Input
                    {...register("name", {
                      required: "名称是必需的",
                    })}
                    placeholder="例如: API Token for CI/CD"
                    type="text"
                  />
                </Field>
                <Field
                  invalid={!!errors.description}
                  errorText={errors.description?.message}
                  label="描述（可选）"
                >
                  <Textarea
                    {...register("description")}
                    placeholder="描述此 token 的用途..."
                    rows={3}
                  />
                </Field>
              </VStack>
            </DialogBody>
            <DialogFooter gap={2}>
              <ButtonGroup>
                <DialogActionTrigger asChild>
                  <Button
                    variant="subtle"
                    colorPalette="gray"
                    disabled={isSubmitting}
                  >
                    取消
                  </Button>
                </DialogActionTrigger>
                <Button variant="solid" type="submit" loading={isSubmitting}>
                  创建
                </Button>
              </ButtonGroup>
            </DialogFooter>
          </form>
        )}
        <DialogCloseTrigger />
      </DialogContent>
    </DialogRoot>
  )
}

export default AddToken
