import {
  Box,
  Button,
  Container,
  Heading,
  HStack,
  List,
  Text,
  VStack,
} from "@chakra-ui/react"
import { createFileRoute, Link as RouterLink } from "@tanstack/react-router"
import { FaCopy } from "react-icons/fa"

import useAuth from "@/hooks/useAuth"
import useCustomToast from "@/hooks/useCustomToast"

export const Route = createFileRoute("/_layout/")({
  component: Dashboard,
})

function Dashboard() {
  const { user: currentUser } = useAuth()
  const { showSuccessToast } = useCustomToast()

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    showSuccessToast("代码已复制到剪贴板！")
  }

  return (
    <Container maxW="full">
      <Box pt={12} m={4}>
        <Text fontSize="2xl" truncate maxW="sm">
          Hi, {currentUser?.full_name || currentUser?.email} 👋🏼
        </Text>
        <Text>Welcome back, nice to see you again!</Text>
      </Box>

      <Box
        mt={8}
        p={6}
        borderWidth={1}
        borderRadius="md"
        bg="gray.50"
        _dark={{ bg: "gray.800" }}
      >
        <Heading size="md" mb={4}>
          如何使用 API Token
        </Heading>
        <VStack align="start" spacing={4}>
          <Text>
            要通过 API 访问您的资源，您需要创建一个 API Token 并在请求中使用它。
          </Text>
          <Heading size="sm">步骤 1: 创建 Token</Heading>
          <List.Root as="ol" ml={4}>
            <List.Item>点击左侧菜单中的 "Tokens"。</List.Item>
            <List.Item>点击 "创建 Token" 按钮。</List.Item>
            <List.Item>填写名称和描述（可选），然后点击 "创建"。</List.Item>
            <List.Item>
              复制生成的 Token（注意：Token 只显示一次，请妥善保存）。
            </List.Item>
          </List.Root>
          <Heading size="sm">步骤 2: 在代码中使用 Token</Heading>
          <Text>在您的 API 请求中添加 Authorization header：</Text>
          <HStack>
            <Box
              flex={1}
              p={3}
              bg="gray.100"
              _dark={{ bg: "gray.700" }}
              borderRadius="md"
              fontFamily="mono"
              fontSize="sm"
            >
              Authorization: Bearer YOUR_TOKEN_HERE
            </Box>
            <Button
              size="sm"
              onClick={() =>
                copyToClipboard("Authorization: Bearer YOUR_TOKEN_HERE")
              }
            >
              <FaCopy />
            </Button>
          </HStack>
          <Text>示例（使用 curl）：</Text>
          <HStack>
            <Box
              flex={1}
              p={3}
              bg="gray.100"
              _dark={{ bg: "gray.700" }}
              borderRadius="md"
              fontFamily="mono"
              fontSize="sm"
            >
              curl -H "Authorization: Bearer YOUR_TOKEN_HERE"
              https://your-api.com/items/
            </Box>
            <Button
              size="sm"
              onClick={() =>
                copyToClipboard(
                  'curl -H "Authorization: Bearer YOUR_TOKEN_HERE" https://your-api.com/items/',
                )
              }
            >
              <FaCopy />
            </Button>
          </HStack>
          <Text>示例（使用 Python）：</Text>
          <HStack>
            <Box
              flex={1}
              p={3}
              bg="gray.100"
              _dark={{ bg: "gray.700" }}
              borderRadius="md"
              fontFamily="mono"
              fontSize="sm"
            >
              {`import requests

headers = {"Authorization": "Bearer YOUR_TOKEN_HERE"}
response = requests.get("https://your-api.com/items/", headers=headers)`}
            </Box>
            <Button
              size="sm"
              onClick={() =>
                copyToClipboard(`import requests

headers = {"Authorization": "Bearer YOUR_TOKEN_HERE"}
response = requests.get("https://your-api.com/items/", headers=headers)`)
              }
            >
              <FaCopy />
            </Button>
          </HStack>
          <Button asChild variant="outline">
            <RouterLink to="/tokens">前往 Tokens 页面</RouterLink>
          </Button>
        </VStack>
      </Box>
    </Container>
  )
}
