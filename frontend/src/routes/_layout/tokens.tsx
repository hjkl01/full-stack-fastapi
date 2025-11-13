import {
  Badge,
  Button,
  Container,
  EmptyState,
  Flex,
  Heading,
  HStack,
  IconButton,
  Table,
  Text,
  VStack,
} from "@chakra-ui/react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { FaTrash } from "react-icons/fa"
import { FiSearch } from "react-icons/fi"
import { z } from "zod"

import { type ApiError, TokensService } from "@/client"
import PendingTokens from "@/components/Pending/PendingTokens"
import AddToken from "@/components/Tokens/AddToken"
import {
  PaginationItems,
  PaginationNextTrigger,
  PaginationPrevTrigger,
  PaginationRoot,
} from "@/components/ui/pagination.tsx"
import useCustomToast from "@/hooks/useCustomToast"
import { handleError } from "@/utils"

const tokensSearchSchema = z.object({
  page: z.number().catch(1),
})

const PER_PAGE = 10

function getTokensQueryOptions({ page }: { page: number }) {
  return {
    queryFn: () =>
      TokensService.readTokens({
        skip: (page - 1) * PER_PAGE,
        limit: PER_PAGE,
      }),
    queryKey: ["tokens", { page }],
  }
}

export const Route = createFileRoute("/_layout/tokens")({
  component: Tokens,
  validateSearch: (search) => tokensSearchSchema.parse(search),
})

function TokensTable() {
  const navigate = useNavigate({ from: Route.fullPath })
  const { page } = Route.useSearch()
  const queryClient = useQueryClient()
  const { showSuccessToast } = useCustomToast()

  const { data, isLoading, isPlaceholderData } = useQuery({
    ...getTokensQueryOptions({ page }),
    placeholderData: (prevData) => prevData,
  })

  const setPage = (page: number) => {
    navigate({
      to: "/tokens",
      search: (prev) => ({ ...prev, page }),
    })
  }

  const tokens = data?.data.slice(0, PER_PAGE) ?? []
  const count = data?.count ?? 0

  const deleteMutation = useMutation({
    mutationFn: (id: string) => TokensService.deleteToken({ id }),
    onSuccess: () => {
      showSuccessToast("Token deleted successfully.")
      queryClient.invalidateQueries({ queryKey: ["tokens"] })
    },
    onError: (err: ApiError) => handleError(err),
  })

  const revokeMutation = useMutation({
    mutationFn: (id: string) => TokensService.revokeToken({ id }),
    onSuccess: () => {
      showSuccessToast("Token revoked successfully.")
      queryClient.invalidateQueries({ queryKey: ["tokens"] })
    },
    onError: (err: ApiError) => handleError(err),
  })

  const activateMutation = useMutation({
    mutationFn: (id: string) => TokensService.activateToken({ id }),
    onSuccess: () => {
      showSuccessToast("Token activated successfully.")
      queryClient.invalidateQueries({ queryKey: ["tokens"] })
    },
    onError: (err: ApiError) => handleError(err),
  })

  if (isLoading) {
    return <PendingTokens />
  }

  if (tokens.length === 0) {
    return (
      <EmptyState.Root>
        <EmptyState.Content>
          <EmptyState.Indicator>
            <FiSearch />
          </EmptyState.Indicator>
          <VStack textAlign="center">
            <EmptyState.Title>You don't have any tokens yet</EmptyState.Title>
            <EmptyState.Description>
              Create a new token to get started
            </EmptyState.Description>
          </VStack>
        </EmptyState.Content>
      </EmptyState.Root>
    )
  }

  return (
    <>
      <Table.Root size={{ base: "sm", md: "md" }}>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader w="sm">名称</Table.ColumnHeader>
            <Table.ColumnHeader w="md">描述</Table.ColumnHeader>
            <Table.ColumnHeader w="sm">状态</Table.ColumnHeader>
            <Table.ColumnHeader w="sm">创建时间</Table.ColumnHeader>
            <Table.ColumnHeader w="sm">最后使用</Table.ColumnHeader>
            <Table.ColumnHeader w="sm">操作</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {tokens?.map((token) => (
            <Table.Row key={token.id} opacity={isPlaceholderData ? 0.5 : 1}>
              <Table.Cell truncate maxW="sm">
                {token.name}
              </Table.Cell>
              <Table.Cell truncate maxW="md">
                {token.description || "-"}
              </Table.Cell>
              <Table.Cell>
                <Badge colorPalette={token.is_active ? "green" : "red"}>
                  {token.is_active ? "激活" : "已撤销"}
                </Badge>
              </Table.Cell>
              <Table.Cell>
                <Text fontSize="sm">
                  {new Date(token.created_at).toLocaleDateString()}
                </Text>
              </Table.Cell>
              <Table.Cell>
                <Text fontSize="sm">
                  {token.last_used_at
                    ? new Date(token.last_used_at).toLocaleDateString()
                    : "从未使用"}
                </Text>
              </Table.Cell>
              <Table.Cell>
                <HStack gap={2}>
                  {token.is_active ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => revokeMutation.mutate(token.id)}
                      loading={revokeMutation.isPending}
                    >
                      撤销
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => activateMutation.mutate(token.id)}
                      loading={activateMutation.isPending}
                    >
                      激活
                    </Button>
                  )}
                  <IconButton
                    aria-label="Delete token"
                    size="sm"
                    variant="ghost"
                    colorPalette="red"
                    onClick={() => deleteMutation.mutate(token.id)}
                    loading={deleteMutation.isPending}
                  >
                    <FaTrash />
                  </IconButton>
                </HStack>
              </Table.Cell>
            </Table.Row>
          ))}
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

function Tokens() {
  return (
    <Container maxW="full">
      <Heading size="lg" pt={12} mb={4}>
        Token 管理
      </Heading>
      <AddToken />
      <TokensTable />
    </Container>
  )
}
