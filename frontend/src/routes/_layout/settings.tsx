import { Container, Heading } from "@chakra-ui/react"
import { createFileRoute } from "@tanstack/react-router"

import Appearance from "@/components/UserSettings/Appearance"
import ChangePassword from "@/components/UserSettings/ChangePassword"
import UserInformation from "@/components/UserSettings/UserInformation"
import { Tabs } from "@/components/ui/tabs"

export const Route = createFileRoute("/_layout/settings")({
  component: UserSettings,
})

function UserSettings() {
  return (
    <Container maxW="full">
      <Heading size="lg" pt={12} pb={4}>
        User Settings
      </Heading>
      <Tabs.Root defaultValue="profile" variant="enclosed">
        <Tabs.List>
          <Tabs.Trigger value="profile">My profile</Tabs.Trigger>
          <Tabs.Trigger value="password">Password</Tabs.Trigger>
          <Tabs.Trigger value="appearance">Appearance</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="profile">
          <UserInformation />
        </Tabs.Content>
        <Tabs.Content value="password">
          <ChangePassword />
        </Tabs.Content>
        <Tabs.Content value="appearance">
          <Appearance />
        </Tabs.Content>
      </Tabs.Root>
    </Container>
  )
}
