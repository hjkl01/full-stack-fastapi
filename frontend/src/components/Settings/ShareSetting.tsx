import {
  Box,
  Button,
  ButtonGroup,
  DialogActionTrigger,
  HStack,
  IconButton,
  Input,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { type SubmitHandler, useForm } from "react-hook-form"
import { FaShare, FaTrash } from "react-icons/fa"

import {
  type ApiError,
  type SettingPublic,
  type SettingSharePublic,
  SettingsService,
} from "@/client"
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

interface ShareSettingProps {
  setting: SettingPublic
}

interface ShareSettingForm {
  username: string
}

const ShareSetting = ({ setting }: ShareSettingProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const queryClient = useQueryClient()
  const { showSuccessToast } = useCustomToast()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ShareSettingForm>({
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      username: "",
    },
  })

  const mutation = useMutation({
    mutationFn: (data: ShareSettingForm) =>
      SettingsService.shareSetting({
        id: setting.id,
        requestBody: { username: data.username },
      }),
    onSuccess: () => {
      showSuccessToast("Setting shared successfully.")
      reset()
      // keep open so user sees updated list; close if you prefer
      // setIsOpen(false)
    },
    onError: (err: ApiError) => {
      handleError(err)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] })
      queryClient.invalidateQueries({ queryKey: ["settingShares", setting.id] })
    },
  })

  // Query for existing shares
  const { data: sharesData, isLoading: isSharesLoading } = useQuery<
    SettingSharePublic[]
  >({
    queryKey: ["settingShares", setting.id],
    queryFn: () =>
      SettingsService.getSettingShares({
        id: setting.id,
      }) as unknown as Promise<SettingSharePublic[]>,
    enabled: isOpen,
  })

  const unshareMutation = useMutation({
    mutationFn: (userId: string) =>
      SettingsService.unshareSetting({ id: setting.id, userId }),
    onSuccess: () => {
      showSuccessToast("Share removed.")
      queryClient.invalidateQueries({ queryKey: ["settings"] })
      queryClient.invalidateQueries({ queryKey: ["settingShares", setting.id] })
    },
    onError: (err: ApiError) => handleError(err),
  })

  const onSubmit: SubmitHandler<ShareSettingForm> = async (data) => {
    mutation.mutate(data)
  }

  return (
    <DialogRoot
      size={{ base: "xs", md: "md" }}
      placement="center"
      open={isOpen}
      onOpenChange={({ open }) => setIsOpen(open)}
    >
      <DialogTrigger asChild>
        <Button variant="ghost">
          <FaShare fontSize="16px" />
          Share Setting
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>Share Setting</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Text mb={4}>
              Share this setting with another user by their username (email).
            </Text>
            <VStack gap={4}>
              <Field
                required
                invalid={!!errors.username}
                errorText={errors.username?.message}
                label="Username (Email)"
              >
                <Input
                  {...register("username", {
                    required: "Username is required",
                  })}
                  placeholder="user@example.com"
                  type="email"
                />
              </Field>
              <Box w="full">
                <Text fontSize="sm" mb={2} color="gray.600">
                  已分享的用户
                </Text>
                {isSharesLoading ? (
                  <Spinner size="sm" />
                ) : sharesData && sharesData.length > 0 ? (
                  <VStack align="stretch" gap={2}>
                    {sharesData.map((share) => (
                      <HStack
                        key={share.id}
                        justifyContent="space-between"
                        w="full"
                      >
                        <Text fontSize="sm" lineClamp={1}>
                          {share.shared_with_user?.full_name ||
                            share.shared_with_user?.email ||
                            "未知用户"}
                        </Text>
                        <IconButton
                          aria-label="Unshare"
                          size="sm"
                          onClick={() =>
                            unshareMutation.mutate(share.shared_with_user_id)
                          }
                          loading={unshareMutation.isPending}
                        >
                          <FaTrash />
                        </IconButton>
                      </HStack>
                    ))}
                  </VStack>
                ) : (
                  <Text fontSize="sm" color="gray.500">
                    无
                  </Text>
                )}
              </Box>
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
                  Cancel
                </Button>
              </DialogActionTrigger>
              <Button variant="solid" type="submit" loading={isSubmitting}>
                Share
              </Button>
            </ButtonGroup>
          </DialogFooter>
        </form>
        <DialogCloseTrigger />
      </DialogContent>
    </DialogRoot>
  )
}

export default ShareSetting
