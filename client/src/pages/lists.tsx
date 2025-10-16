import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Folder, Plus, Tag as TagIcon, Trash2, Edit, Users } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { CreatorList, Tag } from "@shared/schema";

const listSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  color: z.string().optional(),
});

const tagSchema = z.object({
  name: z.string().min(1, "Tag name is required"),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, "Must be a valid hex color"),
});

type ListFormData = z.infer<typeof listSchema>;
type TagFormData = z.infer<typeof tagSchema>;

const TAG_COLORS = [
  "#9333ea", // Purple
  "#3b82f6", // Blue
  "#10b981", // Green
  "#f59e0b", // Amber
  "#ef4444", // Red
  "#ec4899", // Pink
  "#8b5cf6", // Violet
  "#06b6d4", // Cyan
];

export default function ListsPage() {
  const { toast } = useToast();
  const [isCreatingList, setIsCreatingList] = useState(false);
  const [isCreatingTag, setIsCreatingTag] = useState(false);

  const { data: lists, isLoading: listsLoading, isError: listsError } = useQuery<CreatorList[]>({
    queryKey: ["/api/lists"],
  });

  const { data: tags, isLoading: tagsLoading, isError: tagsError } = useQuery<Tag[]>({
    queryKey: ["/api/tags"],
  });

  const listForm = useForm<ListFormData>({
    resolver: zodResolver(listSchema),
    defaultValues: {
      name: "",
      description: "",
      color: TAG_COLORS[0],
    },
  });

  const tagForm = useForm<TagFormData>({
    resolver: zodResolver(tagSchema),
    defaultValues: {
      name: "",
      color: TAG_COLORS[0],
    },
  });

  const createListMutation = useMutation({
    mutationFn: async (data: ListFormData) => {
      const res = await apiRequest("POST", "/api/lists", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
      toast({
        title: "List created",
        description: "Your creator list has been created successfully",
      });
      setIsCreatingList(false);
      listForm.reset();
    },
  });

  const createTagMutation = useMutation({
    mutationFn: async (data: TagFormData) => {
      const res = await apiRequest("POST", "/api/tags", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      toast({
        title: "Tag created",
        description: "Your tag has been created successfully",
      });
      setIsCreatingTag(false);
      tagForm.reset();
    },
  });

  const deleteListMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/lists/${id}`, null);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
      toast({
        title: "List deleted",
        description: "The creator list has been deleted",
      });
    },
  });

  const deleteTagMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/tags/${id}`, null);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      toast({
        title: "Tag deleted",
        description: "The tag has been deleted",
      });
    },
  });

  const onCreateList = (data: ListFormData) => {
    createListMutation.mutate(data);
  };

  const onCreateTag = (data: TagFormData) => {
    createTagMutation.mutate(data);
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Lists & Tags</h1>
          <p className="text-muted-foreground mt-1">Organize creators with custom lists and tags</p>
        </div>
      </div>

      {/* Lists Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Creator Lists</h2>
          <Dialog open={isCreatingList} onOpenChange={setIsCreatingList}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-list">
                <Plus className="w-4 h-4 mr-2" />
                New List
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="dialog-create-list">
              <DialogHeader>
                <DialogTitle>Create New List</DialogTitle>
                <DialogDescription>
                  Create a custom list to organize your creators
                </DialogDescription>
              </DialogHeader>
              <Form {...listForm}>
                <form onSubmit={listForm.handleSubmit(onCreateList)} className="space-y-4">
                  <FormField
                    control={listForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>List Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Top Picks, Gaming Influencers" {...field} data-testid="input-list-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={listForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="Describe this list..." {...field} data-testid="input-list-description" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={listForm.control}
                    name="color"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Color</FormLabel>
                        <div className="flex gap-2">
                          {TAG_COLORS.map((color) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => field.onChange(color)}
                              className={`w-8 h-8 rounded-md border-2 transition-all ${
                                field.value === color ? "border-foreground scale-110" : "border-transparent"
                              }`}
                              style={{ backgroundColor: color }}
                              data-testid={`button-color-${color}`}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex gap-2 justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsCreatingList(false)}
                      data-testid="button-cancel-list"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createListMutation.isPending} data-testid="button-submit-list">
                      {createListMutation.isPending ? "Creating..." : "Create List"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {listsLoading && (
            <>
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="pt-6">
                    <div className="h-20 bg-muted rounded" />
                  </CardContent>
                </Card>
              ))}
            </>
          )}
          {listsError && (
            <Card className="col-span-full border-destructive">
              <CardContent className="pt-6 text-center text-destructive">
                <p>Failed to load lists. Please try again.</p>
              </CardContent>
            </Card>
          )}
          {!listsLoading && !listsError && lists && lists.length === 0 && (
            <Card className="col-span-full">
              <CardContent className="pt-6 text-center text-muted-foreground">
                <Folder className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No lists yet. Create your first list to get started!</p>
              </CardContent>
            </Card>
          )}
          {!listsLoading && !listsError && lists?.map((list) => (
            <Card key={list.id} data-testid={`card-list-${list.id}`} className="hover-elevate">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: list.color || TAG_COLORS[0] }}
                    />
                    <CardTitle className="text-lg">{list.name}</CardTitle>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => deleteListMutation.mutate(list.id)}
                    data-testid={`button-delete-list-${list.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                {list.description && (
                  <CardDescription className="mt-2">{list.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="w-4 h-4" />
                  <span>0 creators</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Tags Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Tags</h2>
          <Dialog open={isCreatingTag} onOpenChange={setIsCreatingTag}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-tag">
                <Plus className="w-4 h-4 mr-2" />
                New Tag
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="dialog-create-tag">
              <DialogHeader>
                <DialogTitle>Create New Tag</DialogTitle>
                <DialogDescription>
                  Tags help you categorize and filter creators quickly
                </DialogDescription>
              </DialogHeader>
              <Form {...tagForm}>
                <form onSubmit={tagForm.handleSubmit(onCreateTag)} className="space-y-4">
                  <FormField
                    control={tagForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tag Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Family Friendly, Tech Reviewer" {...field} data-testid="input-tag-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={tagForm.control}
                    name="color"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Color</FormLabel>
                        <div className="flex gap-2">
                          {TAG_COLORS.map((color) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => field.onChange(color)}
                              className={`w-8 h-8 rounded-md border-2 transition-all ${
                                field.value === color ? "border-foreground scale-110" : "border-transparent"
                              }`}
                              style={{ backgroundColor: color }}
                              data-testid={`button-tag-color-${color}`}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex gap-2 justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsCreatingTag(false)}
                      data-testid="button-cancel-tag"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createTagMutation.isPending} data-testid="button-submit-tag">
                      {createTagMutation.isPending ? "Creating..." : "Create Tag"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="pt-6">
            {tagsLoading ? (
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-6 w-24 bg-muted rounded animate-pulse" />
                ))}
              </div>
            ) : tagsError ? (
              <div className="text-center text-destructive">
                <p>Failed to load tags. Please try again.</p>
              </div>
            ) : tags && tags.length === 0 ? (
              <div className="text-center text-muted-foreground">
                <TagIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No tags yet. Create your first tag to categorize creators!</p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {tags?.map((tag) => (
                  <div
                    key={tag.id}
                    className="flex items-center gap-2 group"
                    data-testid={`tag-${tag.id}`}
                  >
                    <Badge
                      style={{ backgroundColor: tag.color }}
                      className="text-white"
                    >
                      {tag.name}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => deleteTagMutation.mutate(tag.id)}
                      data-testid={`button-delete-tag-${tag.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
