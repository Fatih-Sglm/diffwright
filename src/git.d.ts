import { Uri } from 'vscode';

export interface Change { readonly uri: Uri; readonly status: number }
export interface Branch { readonly name?: string }
export interface InputBox { value: string }
export interface RepositoryState {
  readonly HEAD: Branch | undefined;
  readonly indexChanges: Change[];
  readonly workingTreeChanges: Change[];
}
export interface Repository {
  readonly rootUri: Uri;
  readonly inputBox: InputBox;
  readonly state: RepositoryState;
  diff(cached?: boolean): Promise<string>;
}
export interface API { readonly repositories: Repository[] }
export interface GitExtension { getAPI(version: 1): API }
