import { Component, type ReactNode } from 'react';
import { Alert, Button } from '@mui/material';

// Keep a failed product view from taking down the shared administration shell.
export default class ProductAdminBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <Alert severity="error" action={<Button color="inherit" onClick={() => this.setState({ failed: false })}>Повторить</Button>}>Не удалось открыть раздел продукта. Другие продукты и общие разделы остаются доступны.</Alert> : this.props.children;
  }
}
