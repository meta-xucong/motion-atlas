import React from 'react';
import {art,titles} from './shared.jsx';

export default function Sample({C,id}){
  const {Dialog,Accordion,Tabs}=C;
  if(id==='au-dialog')return <Dialog.Root modal={false}>
    <Dialog.Trigger className="sample-button">View details</Dialog.Trigger>
    <Dialog.Content className="absolute inset-0 m-auto w-80 h-fit rounded-2xl border bg-white p-6 shadow-xl">
      <Dialog.Title className="text-2xl font-bold">Form studies</Dialog.Title>
      <Dialog.Description className="my-4 text-zinc-600">Eight objects in soft light.</Dialog.Description>
      <Dialog.Close className="rounded-lg bg-zinc-900 px-5 py-2 text-white">Close</Dialog.Close>
    </Dialog.Content>
  </Dialog.Root>;
  if(id==='au-accordion')return <Accordion.Root type="single" collapsible defaultValue="Matter" className="w-96 bg-white border rounded-2xl px-5">
    {titles.slice(0,3).map((name,i)=><Accordion.Item key={name} value={name} className="border-b last:border-0">
      <Accordion.Header><Accordion.Trigger className="flex w-full justify-between py-4 text-lg font-semibold">{name}<span>＋</span></Accordion.Trigger></Accordion.Header>
      <Accordion.Content className="overflow-hidden">{art(i,'rounded-lg h-24 mb-4 w-full object-cover')}</Accordion.Content>
    </Accordion.Item>)}
  </Accordion.Root>;
  if(id==='au-tabs')return <Tabs.Root defaultValue="Matter" className="w-96">
    <Tabs.List className="flex gap-2 mb-4 justify-center">
      {titles.slice(0,3).map(name=><Tabs.Trigger key={name} value={name} className="rounded-lg data-selected:bg-zinc-900 data-selected:text-white px-6 py-3">{name}</Tabs.Trigger>)}
    </Tabs.List>
    {titles.slice(0,3).map((name,i)=><Tabs.Content key={name} value={name}>{art(i,'h-52 w-full rounded-xl object-cover')}</Tabs.Content>)}
  </Tabs.Root>;
  throw Error('Unknown component');
}
