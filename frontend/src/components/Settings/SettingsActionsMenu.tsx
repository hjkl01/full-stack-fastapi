import { IconButton } from "@chakra-ui/react"
import { BsThreeDotsVertical } from "react-icons/bs"
import type { SettingPublic } from "@/client"
import { MenuContent, MenuRoot, MenuTrigger } from "../ui/menu"
import DeleteSetting from "./DeleteSetting"
import EditSetting from "./EditSetting"
import ShareSetting from "./ShareSetting"

interface SettingsActionsMenuProps {
  setting: SettingPublic
  isOwner: boolean
}

export const SettingsActionsMenu = ({
  setting,
  isOwner,
}: SettingsActionsMenuProps) => {
  return (
    <MenuRoot>
      <MenuTrigger asChild>
        <IconButton variant="ghost" color="inherit">
          <BsThreeDotsVertical />
        </IconButton>
      </MenuTrigger>
      <MenuContent>
        {isOwner && <EditSetting setting={setting} />}
        {isOwner && <ShareSetting setting={setting} />}
        {isOwner && <DeleteSetting id={setting.id} />}
      </MenuContent>
    </MenuRoot>
  )
}
