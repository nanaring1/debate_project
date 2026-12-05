
import { MessageCircle, UserRound } from "lucide-react";

interface HeaderProps {
  nickname: string;
}

export default function Header({ nickname }: HeaderProps) {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="logo">
          <MessageCircle size={27} />
          <span>아리스토텔레스는 말했다.</span>
        </div>

        <div className="profile">
          <UserRound size={18} />
          <span>{nickname}</span>
        </div>
      </div>
    </header>
  );
}
