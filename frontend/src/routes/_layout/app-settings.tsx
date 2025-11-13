import {
  Container,
  EmptyState,
  Flex,
  Heading,
  Table,
  Text,
  VStack,
} from "@chakra-ui/react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { FiSearch } from "react-icons/fi"
import { z } from "zod"

import { type SettingPublic, SettingsService, type UserPublic } from "@/client"
import PendingSettings from "@/components/Pending/PendingSettings"
import AddSetting from "@/components/Settings/AddSetting"
import { SettingsActionsMenu } from "@/components/Settings/SettingsActionsMenu"
import {
  PaginationItems,
  PaginationNextTrigger,
  PaginationPrevTrigger,
  PaginationRoot,
} from "@/components/ui/pagination.tsx"

const appSettingsSearchSchema = z.object({
  page: z.number().catch(1),
})

const PER_PAGE = 5

function getSettingsQueryOptions({ page }: { page: number }) {
  return {
    queryFn: () =>
      SettingsService.readSettings({
        skip: (page - 1) * PER_PAGE,
        limit: PER_PAGE,
      }),
    queryKey: ["settings", { page }],
  }
}

export const Route = createFileRoute("/_layout/app-settings")({
  component: AppSettings,
  validateSearch: (search) => appSettingsSearchSchema.parse(search),
})

function SettingsTable() {
  const navigate = useNavigate({ from: Route.fullPath })
  const { page } = Route.useSearch()
  const queryClient = useQueryClient()

  const { data, isLoading, isPlaceholderData } = useQuery({
    ...getSettingsQueryOptions({ page }),
    placeholderData: (prevData) => prevData,
  })

  const currentUser = queryClient.getQueryData<UserPublic>(["currentUser"])

  const setPage = (page: number) => {
    navigate({
      to: "/app-settings",
      search: (prev) => ({ ...prev, page }),
    })
  }

  const settings = data?.data.slice(0, PER_PAGE) ?? []
  const count = data?.count ?? 0

  if (isLoading) {
    return <PendingSettings />
  }

  if (settings.length === 0) {
    return (
      <EmptyState.Root>
        <EmptyState.Content>
          <EmptyState.Indicator>
            <FiSearch />
          </EmptyState.Indicator>
          <VStack textAlign="center">
            <EmptyState.Title>You don't have any settings yet</EmptyState.Title>
            <EmptyState.Description>
              Add a new setting to get started
            </EmptyState.Description>
          </VStack>
        </EmptyState.Content>
      </EmptyState.Root>
    )
  }

  // Check if user is owner of each setting
  const isOwner = (setting: SettingPublic) => {
    if (currentUser?.is_superuser) return true
    return setting.owner_id === currentUser?.id
  }

  return (
    <>
      <Table.Root size={{ base: "sm", md: "md" }}>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader w="sm">Key</Table.ColumnHeader>
            <Table.ColumnHeader w="sm">Value</Table.ColumnHeader>
            <Table.ColumnHeader w="sm">创建者</Table.ColumnHeader>
            <Table.ColumnHeader w="md">分享给</Table.ColumnHeader>
            <Table.ColumnHeader w="sm">Actions</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {settings?.map((setting) => {
            const sharedUsers =
              setting.shares?.map(
                (share) =>
                  share.shared_with_user?.full_name ||
                  share.shared_with_user?.email ||
                  "未知",
              ) || []

            return (
              <Table.Row key={setting.id} opacity={isPlaceholderData ? 0.5 : 1}>
                <Table.Cell truncate maxW="sm">
                  {setting.key}
                </Table.Cell>
                <Table.Cell truncate maxW="30%">
                  {setting.value}
                </Table.Cell>
                <Table.Cell truncate maxW="sm">
                  {setting.owner?.full_name || setting.owner?.email || "未知"}
                </Table.Cell>
                <Table.Cell maxW="md">
                  {sharedUsers.length > 0 ? (
                    <Text fontSize="sm" lineClamp={3}>
                      {sharedUsers.join(", ")}
                    </Text>
                  ) : (
                    <Text fontSize="sm" color="gray.500">
                      无
                    </Text>
                  )}
                </Table.Cell>
                <Table.Cell>
                  <SettingsActionsMenu
                    setting={setting}
                    isOwner={isOwner(setting)}
                  />
                </Table.Cell>
              </Table.Row>
            )
          })}
        </Table.Body>
      </Table.Root>
      <Flex justifyContent="flex-end" mt={4}>
        <PaginationRoot
          count={count}
          pageSize={PER_PAGE}
          onPageChange={({ page }) => setPage(page)}
        >
          <Flex>
            <PaginationPrevTrigger />
            <PaginationItems />
            <PaginationNextTrigger />
          </Flex>
        </PaginationRoot>
      </Flex>
    </>
  )
}

function AppSettings() {
  return (
    <Container maxW="full">
      <Heading size="lg" pt={12}>
        Settings Management
      </Heading>
      <AddSetting />
      <SettingsTable />
    </Container>
  )
}
