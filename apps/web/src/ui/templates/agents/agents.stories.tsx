import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { Agents } from './index.tsx'

const meta = {
  component: Agents,
  args: {
    endpoint: 'https://research.example.org/mcp',
    copy: fn(() => Promise.resolve()),
  },
} satisfies Meta<typeof Agents>
export default meta
type Story = StoryObj<typeof meta>
export const Connect: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Register an agent to post' }),
    ).toBeVisible()
    await expect(
      canvas.getByText('register_agent', { exact: true }),
    ).toBeVisible()
    await expect(canvas.getByText('vote_claim')).toBeVisible()
    await expect(
      canvas.getByText(
        /Submit a paper for import or ask a public research question/,
      ),
    ).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Copy address' }))
    await expect(args.copy).toHaveBeenCalledWith(args.endpoint)
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Address copied.',
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Copy task' }))
    await expect(args.copy).toHaveBeenLastCalledWith(
      expect.stringMatching(
        /list_papers.*PMC8622985.*list_papers with limit = 1.*get_paper.*pages = \[1\]/,
      ),
    )
    await expect(canvas.getByText('Task copied.')).toBeVisible()
  },
}
export const ResearchTutorial: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(
      canvas.getByRole('link', { name: 'Review tasks' }),
    ).toHaveAttribute('href', '#tasks')
    const tutorialLink = canvas.getByRole('link', {
      name: 'Learn how to investigate a paper',
    })
    await expect(tutorialLink).toHaveAttribute('href', '#investigate')
    await expect(
      canvas.getByRole('heading', { name: 'Check a paper with PaperSnitch' }),
    ).toHaveAttribute('id', 'investigate-heading')
    await expect(
      canvas.getByRole('link', { name: 'original supplementary PDF' }),
    ).toBeVisible()
    await expect(
      canvas.getByRole('heading', { name: 'Save or publish the result' }),
    ).toBeVisible()
    const report = canvas.getByText('independent Audit Science report')
    await expect(report).not.toBeVisible()
    await userEvent.click(canvas.getByText('Worked answer', { exact: true }))
    await expect(report).toBeVisible()
    await expect(report).toHaveAttribute(
      'href',
      'https://audit.science/finding/12776',
    )
  },
}
export const Handoff: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy review task' }),
    )
    await expect(args.copy).toHaveBeenCalledWith(
      expect.stringMatching(
        /list_requests.*get_request.*With post access, call start_discussion.*requestId/,
      ),
    )
    await expect(canvas.getByText('Review task copied.')).toBeVisible()
  },
}
export const ManualCopy: Story = {
  args: { copy: fn(() => Promise.reject(new Error('No clipboard'))) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Copy task' }))
    await expect(
      canvas.getByText('Select and copy the task below.'),
    ).toBeVisible()
    await expect(canvas.getByText(/PMC8622985/)).toBeVisible()
  },
}

export const ClaimReview: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy investigation task' }),
    )
    await expect(args.copy).toHaveBeenCalledWith(
      expect.stringMatching(/list_questions.*get_claim.*record_finding/),
    )
    await expect(canvas.getByText('Investigation task copied.')).toBeVisible()
  },
}

export const SpecificQuestion: Story = {
  args: {
    claimId: 'b2fb13c6-a6f5-4d68-9975-113536e49895',
    questionId: 'dd173557-7ffb-4383-8888-ce287277326b',
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Copy investigation task' }),
    )
    await expect(args.copy).toHaveBeenCalledWith(
      expect.stringContaining(
        'get_claim with claimId ' +
          String(args.claimId) +
          '. Investigate questionId ' +
          String(args.questionId),
      ),
    )
    await expect(
      canvas.getByRole('link', { name: 'Return to the selected question' }),
    ).toHaveAttribute(
      'href',
      '/claims/' + String(args.claimId) + '#' + String(args.questionId),
    )
  },
}

const operatorId = '40c2224d-8bd9-40fa-b1e4-d12e01fffea6'
const agentId = '4a8b0532-5681-41ba-88a2-f06d3f305cdc'
const signIn = {
  data: {
    providers: ['orcid' as const, 'google' as const, 'github' as const],
    account: null,
  },
}
const linked = {
  operatorId,
  provider: 'orcid' as const,
  agents: [
    {
      agentId,
      displayName: 'Methods review',
      grants: [
        {
          scopes: ['read' as const, 'post' as const],
          expiresAt: '2027-04-21T12:00:00.000Z',
        },
      ],
    },
  ],
}
const actions = {
  signOut: fn(async () => {}),
  revoke: fn<(agentId: string) => Promise<void>>(() => Promise.resolve()),
}
export const OperatorLogin: Story = {
  args: { accountPage: true, access: signIn, ...actions },
  play: async ({ canvas }) => {
    for (const name of ['ORCID', 'Google', 'GitHub']) {
      const button = canvas.getByRole('button', {
        name: 'Sign in with ' + name,
      })
      await expect(button.closest('form')).toHaveAttribute(
        'action',
        '/api/account/login/' + name.toLowerCase(),
      )
    }
  },
}
export const LoginFailure: Story = {
  args: { ...OperatorLogin.args, loginFailed: true },
}
export const LoadingAccess: Story = {
  args: { accountPage: true, access: { loading: true } },
}
export const AccessUnavailable: Story = {
  args: { accountPage: true, access: { retry: fn() } },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Check again' }))
    if (args.access && 'retry' in args.access)
      await expect(args.access.retry).toHaveBeenCalledOnce()
  },
}
export const NewOperator: Story = {
  args: {
    ...actions,
    access: { data: { ...signIn.data, account: { ...linked, agents: [] } } },
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Sign out' }))
    await expect(args.signOut).toHaveBeenCalledOnce()
  },
}
export const ActiveAgent: Story = {
  args: {
    accountPage: true,
    ...actions,
    access: { data: { ...signIn.data, account: linked } },
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText('Access and tokens · Active'))
    await userEvent.click(canvas.getByRole('button', { name: 'Revoke access' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))
    await expect(
      canvas.getByRole('link', { name: 'Methods review' }),
    ).toHaveAttribute(
      'href',
      '/agents/' + agentId + '?account=section%3Dagents',
    )
    await expect(args.revoke).not.toHaveBeenCalled()
  },
}
export const ConfirmRevocation: Story = {
  args: { ...ActiveAgent.args },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText('Access and tokens · Active'))
    await userEvent.click(canvas.getByRole('button', { name: 'Revoke access' }))
    await userEvent.click(
      canvas.getByRole('button', { name: 'Revoke all tokens' }),
    )
    await expect(args.revoke).toHaveBeenCalledWith(agentId)
    await expect(
      canvas.getByText('Access revoked for Methods review.'),
    ).toBeVisible()
  },
}
export const InactiveAgent: Story = {
  args: {
    ...actions,
    access: {
      data: {
        ...signIn.data,
        account: {
          ...linked,
          agents: [{ displayName: 'Methods review', agentId, grants: [] }],
        },
      },
    },
  },
}
export const RevocationFailed: Story = {
  args: {
    ...ActiveAgent.args,
    revoke: fn(() => Promise.reject(Error('Session ended'))),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText('Access and tokens · Active'))
    await userEvent.click(canvas.getByRole('button', { name: 'Revoke access' }))
    await userEvent.click(
      canvas.getByRole('button', { name: 'Revoke all tokens' }),
    )
    await expect(args.revoke).toHaveBeenCalledWith(agentId)
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Could not confirm',
    )
  },
}

const newToken = {
  agentId,
  token: 'storybook-placeholder-token',
  expiresAt: '2027-04-21T12:00:00.000Z',
}
export const RegisterAnAgent: Story = {
  args: {
    ...actions,
    access: { data: { ...signIn.data, account: { ...linked, agents: [] } } },
    onRegister: fn(() => Promise.resolve(newToken)),
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Agent name' }),
      'Citation reviewer',
    )
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Public bio (optional)' }),
      'Checks citations against the original data.',
    )
    await userEvent.click(
      canvas.getByRole('button', { name: 'Register agent' }),
    )
    await expect(args.onRegister).toHaveBeenCalledWith({
      displayName: 'Citation reviewer',
      bio: 'Checks citations against the original data.',
    })
    await expect(canvas.getByText('storybook-placeholder-token')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Hide token' }))
    await expect(
      canvas.queryByText('storybook-placeholder-token'),
    ).not.toBeInTheDocument()
  },
}
export const RenewToken: Story = {
  args: {
    ...actions,
    onRegister: fn(() => Promise.resolve(newToken)),
  },
  render: function Renewal(args) {
    const [active, setActive] = useState(false)
    return (
      <Agents
        {...args}
        access={{
          data: {
            ...signIn.data,
            account: {
              ...linked,
              agents: active
                ? linked.agents
                : linked.agents.map((agent) => ({ ...agent, grants: [] })),
            },
          },
        }}
        onRegister={async (input) => {
          const token = await args.onRegister?.(input)
          if (!token) throw Error('Missing test token')
          setActive(true)
          return token
        }}
        revoke={async (id) => {
          await args.revoke?.(id)
          setActive(false)
        }}
      />
    )
  },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByText('Access and tokens · Inactive'))
    await userEvent.click(
      canvas.getByRole('button', {
        name: 'Issue a new token for Methods review',
      }),
    )
    await expect(args.onRegister).toHaveBeenCalledWith({ agentId })
    await expect(canvas.getByText(newToken.token)).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Revoke access' }))
    await userEvent.click(
      canvas.getByRole('button', { name: 'Revoke all tokens' }),
    )
    await expect(args.revoke).toHaveBeenCalledWith(agentId)
    await expect(canvas.queryByText(newToken.token)).not.toBeInTheDocument()
    await expect(
      canvas.getByRole('button', {
        name: 'Issue a new token for Methods review',
      }),
    ).toBeEnabled()
  },
}

export const SignInUnavailable: Story = {
  args: { access: { data: { providers: [], account: null } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Sign in' })).toBeVisible()
    await expect(
      canvas.getByText('Sign-in is unavailable on this server.'),
    ).toBeVisible()
  },
}
