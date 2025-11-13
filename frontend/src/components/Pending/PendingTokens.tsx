import { Skeleton, Table } from "@chakra-ui/react"

const PendingTokens = () => {
  return (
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
        {Array.from({ length: 5 }).map((_, index) => (
          <Table.Row key={index}>
            <Table.Cell>
              <Skeleton height="20px" />
            </Table.Cell>
            <Table.Cell>
              <Skeleton height="20px" />
            </Table.Cell>
            <Table.Cell>
              <Skeleton height="20px" width="60px" />
            </Table.Cell>
            <Table.Cell>
              <Skeleton height="20px" />
            </Table.Cell>
            <Table.Cell>
              <Skeleton height="20px" />
            </Table.Cell>
            <Table.Cell>
              <Skeleton height="20px" width="80px" />
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  )
}

export default PendingTokens
